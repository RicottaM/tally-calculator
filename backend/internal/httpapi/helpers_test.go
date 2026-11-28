package httpapi_test

import (
	"bufio"
	"bytes"
	"encoding/json"
	"io"
	"log/slog"
	"mime"
	"net/http"
	"net/http/httptest"
	"reflect"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/RicottaM/tally-calculator/backend/internal/httpapi"
)

const (
	jsonType    = "application/json"
	problemType = "application/problem+json"
	maxInteger  = "99999999999999999999"
)

type problem struct {
	status        int
	title, detail string
}

var noFrontend = fstest.MapFS{}

var contractProblems = map[string]problem{
	"not_found":              {404, "Not Found", "The requested path does not exist."},
	"method_not_allowed":     {405, "Method Not Allowed", "This path does not support the request method."},
	"unsupported_media_type": {415, "Unsupported Media Type", "The request body must be application/json."},
	"payload_too_large":      {413, "Content Too Large", "The request body must not exceed 1024 bytes."},
	"malformed_request":      {400, "Bad Request", "The request body must be a JSON object with exactly the fields of this endpoint."},
	"invalid_operand":        {400, "Bad Request", "Numbers must be strings with at most 20 integer and 20 decimal digits."},
	"invalid_exponent":       {422, "Unprocessable Content", "The exponent must be a whole number from -1000 to 1000."},
	"division_by_zero":       {422, "Unprocessable Content", "Cannot divide by zero."},
	"negative_square_root":   {422, "Unprocessable Content", "Cannot take the square root of a negative number."},
	"result_out_of_range":    {422, "Unprocessable Content", "The result has more than 20 integer digits."},
	"internal_error":         {500, "Internal Server Error", "Something went wrong. Try again."},
}

type request struct {
	method, path, contentType, body string
}

type reply struct {
	status int
	header http.Header
	body   []byte
}

func post(path, body string) request {
	return request{http.MethodPost, path, jsonType, body}
}

func get(path string) request {
	return request{method: http.MethodGet, path: path}
}

func defaultConfig(t *testing.T) httpapi.Config {
	t.Helper()
	cfg, err := httpapi.LoadConfig(func(string) string { return "" })
	if err != nil {
		t.Fatalf("loading the default configuration: %v", err)
	}
	return cfg
}

func newAPI(t *testing.T) http.Handler {
	t.Helper()
	return httpapi.NewHandler(defaultConfig(t), slog.New(slog.DiscardHandler), noFrontend)
}

func send(t *testing.T, handler http.Handler, req request) reply {
	t.Helper()
	return sendBody(t, handler, req, strings.NewReader(req.body))
}

func sendBody(t *testing.T, handler http.Handler, req request, body io.Reader) reply {
	t.Helper()
	httpRequest := httptest.NewRequest(req.method, req.path, body)
	if req.contentType != "" {
		httpRequest.Header.Set("Content-Type", req.contentType)
	}
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, httpRequest)
	return readReply(t, recorder.Result())
}

func readReply(t *testing.T, response *http.Response) reply {
	t.Helper()
	defer response.Body.Close()
	body, err := io.ReadAll(response.Body)
	if err != nil {
		t.Fatalf("reading the response body: %v", err)
	}
	return reply{response.StatusCode, response.Header, body}
}

func assertJSON(t *testing.T, got reply, want map[string]any) {
	t.Helper()
	assertBody(t, got, http.StatusOK, jsonType, want)
}

func assertProblem(t *testing.T, got reply, code string) {
	t.Helper()
	want := contractProblems[code]
	assertBody(t, got, want.status, problemType, map[string]any{
		"type":   "about:blank",
		"title":  want.title,
		"status": float64(want.status),
		"code":   code,
		"detail": want.detail,
	})
}

func assertBody(t *testing.T, got reply, status int, mediaType string, want map[string]any) {
	t.Helper()
	if got.status != status {
		t.Errorf("got status %d, want %d (body %s)", got.status, status, got.body)
	}
	if gotType, _, _ := mime.ParseMediaType(got.header.Get("Content-Type")); gotType != mediaType {
		t.Errorf("got Content-Type %q, want %q", got.header.Get("Content-Type"), mediaType)
	}
	var body map[string]any
	if err := json.Unmarshal(got.body, &body); err != nil {
		t.Fatalf("the body %q is not a JSON object: %v", got.body, err)
	}
	if !reflect.DeepEqual(body, want) {
		t.Errorf("got body %s, want %v", got.body, want)
	}
}

func jsonLogger(output *bytes.Buffer) *slog.Logger {
	return slog.New(slog.NewJSONHandler(output, nil))
}

func logLines(t *testing.T, output *bytes.Buffer) []map[string]any {
	t.Helper()
	var lines []map[string]any
	scanner := bufio.NewScanner(bytes.NewReader(output.Bytes()))
	for scanner.Scan() {
		var line map[string]any
		if err := json.Unmarshal(scanner.Bytes(), &line); err != nil {
			t.Fatalf("log line %q is not structured JSON: %v", scanner.Text(), err)
		}
		lines = append(lines, line)
	}
	return lines
}
