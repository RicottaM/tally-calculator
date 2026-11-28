# API examples

Every example was run against the Docker image on `localhost:8080`. Numbers are strings in both directions. The contract is [api/openapi.yaml](../api/openapi.yaml).

## Operations

### add

```sh
curl -X POST localhost:8080/api/v1/add \
  -H 'Content-Type: application/json' \
  -d '{"a": "0.1", "b": "0.2"}'
# 200 {"result":"0.3"}
```

### subtract

```sh
curl -X POST localhost:8080/api/v1/subtract \
  -H 'Content-Type: application/json' \
  -d '{"a": "1240", "b": "310"}'
# 200 {"result":"930"}
```

### multiply

```sh
curl -X POST localhost:8080/api/v1/multiply \
  -H 'Content-Type: application/json' \
  -d '{"a": "19.99", "b": "3"}'
# 200 {"result":"59.97"}
```

### divide

```sh
curl -X POST localhost:8080/api/v1/divide \
  -H 'Content-Type: application/json' \
  -d '{"a": "129.99", "b": "4"}'
# 200 {"result":"32.4975"}
```

### power

```sh
curl -X POST localhost:8080/api/v1/power \
  -H 'Content-Type: application/json' \
  -d '{"base": "2", "exponent": "10"}'
# 200 {"result":"1024"}
```

### sqrt

```sh
curl -X POST localhost:8080/api/v1/sqrt \
  -H 'Content-Type: application/json' \
  -d '{"value": "2"}'
# 200 {"result":"1.4142135623730950488"}
```

### percent

```sh
curl -X POST localhost:8080/api/v1/percent \
  -H 'Content-Type: application/json' \
  -d '{"value": "20"}'
# 200 {"result":"0.2"}
```

### health

```sh
curl localhost:8080/api/v1/health
# 200 {"status":"ok"}
```

## Errors

Every failure has the same shape (RFC 9457 problem details) and a stable `code`. The server answers with media type `application/problem+json`.

| Code | Status | Meaning |
|---|---|---|
| `division_by_zero` | 422 | Dividing by zero. |
| `negative_square_root` | 422 | The square root of a negative number. |
| `invalid_exponent` | 422 | An exponent that is not a whole number from −1000 to 1000. |
| `result_out_of_range` | 422 | A result with more than 20 whole digits. |
| `invalid_operand` | 400 | A number that is not a plain decimal string within the limits. |
| `malformed_request` | 400 | A body that is not a JSON object with exactly the fields of the endpoint. |
| `unsupported_media_type` | 415 | A body that is not sent as JSON. |
| `payload_too_large` | 413 | A body over 1024 bytes. |
| `method_not_allowed` | 405 | A path called with the wrong method. |
| `not_found` | 404 | A path that does not exist. |
| `internal_error` | 500 | An unexpected failure in the server. It has no example: nothing a client sends should cause it. |

### division_by_zero

```sh
curl -X POST localhost:8080/api/v1/divide \
  -H 'Content-Type: application/json' \
  -d '{"a": "8", "b": "0"}'
# 422 {"type":"about:blank","title":"Unprocessable Content","status":422,"code":"division_by_zero","detail":"Cannot divide by zero."}
```

### negative_square_root

```sh
curl -X POST localhost:8080/api/v1/sqrt \
  -H 'Content-Type: application/json' \
  -d '{"value": "-4"}'
# 422 {"type":"about:blank","title":"Unprocessable Content","status":422,"code":"negative_square_root","detail":"Cannot take the square root of a negative number."}
```

### invalid_exponent

```sh
curl -X POST localhost:8080/api/v1/power \
  -H 'Content-Type: application/json' \
  -d '{"base": "2", "exponent": "0.5"}'
# 422 {"type":"about:blank","title":"Unprocessable Content","status":422,"code":"invalid_exponent","detail":"The exponent must be a whole number from -1000 to 1000."}
```

### result_out_of_range

```sh
curl -X POST localhost:8080/api/v1/multiply \
  -H 'Content-Type: application/json' \
  -d '{"a": "99999999999999999999", "b": "10"}'
# 422 {"type":"about:blank","title":"Unprocessable Content","status":422,"code":"result_out_of_range","detail":"The result has more than 20 integer digits."}
```

### invalid_operand

```sh
curl -X POST localhost:8080/api/v1/add \
  -H 'Content-Type: application/json' \
  -d '{"a": "1e3", "b": "2"}'
# 400 {"type":"about:blank","title":"Bad Request","status":400,"code":"invalid_operand","detail":"Numbers must be strings with at most 20 integer and 20 decimal digits."}
```

### malformed_request

```sh
curl -X POST localhost:8080/api/v1/add \
  -H 'Content-Type: application/json' \
  -d '{"a": "1"}'
# 400 {"type":"about:blank","title":"Bad Request","status":400,"code":"malformed_request","detail":"The request body must be a JSON object with exactly the fields of this endpoint."}
```

### unsupported_media_type

```sh
curl -X POST localhost:8080/api/v1/add \
  -H 'Content-Type: text/plain' \
  -d '{"a": "1", "b": "2"}'
# 415 {"type":"about:blank","title":"Unsupported Media Type","status":415,"code":"unsupported_media_type","detail":"The request body must be application/json."}
```

### payload_too_large

```sh
curl -X POST localhost:8080/api/v1/sqrt \
  -H 'Content-Type: application/json' \
  -d "{\"value\": \"$(printf '%01100d' 0)\"}"
# 413 {"type":"about:blank","title":"Content Too Large","status":413,"code":"payload_too_large","detail":"The request body must not exceed 1024 bytes."}
```

### method_not_allowed

```sh
curl localhost:8080/api/v1/add
# 405 {"type":"about:blank","title":"Method Not Allowed","status":405,"code":"method_not_allowed","detail":"This path does not support the request method."}
```

### not_found

```sh
curl localhost:8080/api/v1/unknown
# 404 {"type":"about:blank","title":"Not Found","status":404,"code":"not_found","detail":"The requested path does not exist."}
```
