#!/bin/sh
set -eu

BASE_URL="${BASE_URL:-http://localhost:8080}"
JSON="Content-Type: application/json"

fail() {
  echo "FAIL $1" >&2
  echo "  expected: $2" >&2
  echo "  got:      $3" >&2
  exit 1
}

check() {
  name="$1"
  expected_status="$2"
  expected_body="$3"
  shift 3
  response="$(curl --silent --show-error --max-time 5 --write-out '\n%{http_code}' "$@")" ||
    fail "$name" "a response" "no response from $BASE_URL"
  status="$(printf '%s' "$response" | tail -n 1)"
  body="$(printf '%s' "$response" | sed '$d')"
  [ "$status" = "$expected_status" ] || fail "$name" "status $expected_status" "status $status, body $body"
  [ "$body" = "$expected_body" ] || fail "$name" "$expected_body" "$body"
  echo "ok   $name"
}

result() {
  printf '{"result":"%s"}' "$1"
}

problem() {
  printf '{"type":"about:blank","title":"%s","status":%s,"code":"%s","detail":"%s"}' "$2" "$1" "$3" "$4"
}

post() {
  name="$1"
  path="$2"
  request="$3"
  expected_status="$4"
  expected_body="$5"
  check "$name" "$expected_status" "$expected_body" --request POST --header "$JSON" --data "$request" "$BASE_URL$path"
}

too_large="$(printf '{"value":"%01100d"}' 0)"

contains() {
  name="$1"
  expected="$2"
  shift 2
  body="$(curl --silent --show-error --fail --max-time 5 "$@")" ||
    fail "$name" "a page" "no page from $BASE_URL"
  case "$body" in
    *"$expected"*) echo "ok   $name" ;;
    *) fail "$name" "a body containing $expected" "$body" ;;
  esac
}

contains "frontend" '<div id="root">' "$BASE_URL/"

check "health" 200 '{"status":"ok"}' "$BASE_URL/api/v1/health"

post "add" /api/v1/add '{"a":"0.1","b":"0.2"}' 200 "$(result 0.3)"
post "subtract" /api/v1/subtract '{"a":"1240","b":"310"}' 200 "$(result 930)"
post "multiply" /api/v1/multiply '{"a":"19.99","b":"3"}' 200 "$(result 59.97)"
post "divide" /api/v1/divide '{"a":"129.99","b":"4"}' 200 "$(result 32.4975)"
post "power" /api/v1/power '{"base":"2","exponent":"10"}' 200 "$(result 1024)"
post "sqrt" /api/v1/sqrt '{"value":"2"}' 200 "$(result 1.4142135623730950488)"
post "percent" /api/v1/percent '{"value":"20"}' 200 "$(result 0.2)"

check "not_found" 404 \
  "$(problem 404 'Not Found' not_found 'The requested path does not exist.')" \
  "$BASE_URL/api/v1/unknown"
check "method_not_allowed" 405 \
  "$(problem 405 'Method Not Allowed' method_not_allowed 'This path does not support the request method.')" \
  "$BASE_URL/api/v1/add"
check "unsupported_media_type" 415 \
  "$(problem 415 'Unsupported Media Type' unsupported_media_type 'The request body must be application/json.')" \
  --request POST --header "Content-Type: text/plain" --data '{"a":"1","b":"2"}' "$BASE_URL/api/v1/add"
post "payload_too_large" /api/v1/sqrt "$too_large" 413 \
  "$(problem 413 'Content Too Large' payload_too_large 'The request body must not exceed 1024 bytes.')"
post "malformed_request" /api/v1/add '{"a":"1"}' 400 \
  "$(problem 400 'Bad Request' malformed_request 'The request body must be a JSON object with exactly the fields of this endpoint.')"
post "invalid_operand" /api/v1/add '{"a":"1e3","b":"2"}' 400 \
  "$(problem 400 'Bad Request' invalid_operand 'Numbers must be strings with at most 20 integer and 20 decimal digits.')"
post "invalid_exponent" /api/v1/power '{"base":"2","exponent":"0.5"}' 422 \
  "$(problem 422 'Unprocessable Content' invalid_exponent 'The exponent must be a whole number from -1000 to 1000.')"
post "division_by_zero" /api/v1/divide '{"a":"8","b":"0"}' 422 \
  "$(problem 422 'Unprocessable Content' division_by_zero 'Cannot divide by zero.')"
post "negative_square_root" /api/v1/sqrt '{"value":"-4"}' 422 \
  "$(problem 422 'Unprocessable Content' negative_square_root 'Cannot take the square root of a negative number.')"
post "result_out_of_range" /api/v1/multiply '{"a":"99999999999999999999","b":"10"}' 422 \
  "$(problem 422 'Unprocessable Content' result_out_of_range 'The result has more than 20 integer digits.')"

echo "smoke test passed against $BASE_URL"
