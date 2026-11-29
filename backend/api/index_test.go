package handler_test

import (
	"encoding/json"
	"mime"
	"net/http"
	"net/http/httptest"
	"reflect"
	"strings"
	"testing"

	handler "github.com/RicottaM/tally-calculator/backend/api"
)

const (
	jsonType    = "application/json"
	problemType = "application/problem+json"
)

func call(method, path, body string) *httptest.ResponseRecorder {
	request := httptest.NewRequest(method, path, strings.NewReader(body))
	if body != "" {
		request.Header.Set("Content-Type", jsonType)
	}
	recorder := httptest.NewRecorder()
	handler.Handler(recorder, request)
	return recorder
}

func problem(status int, title, code, detail string) map[string]any {
	return map[string]any{
		"type": "about:blank", "title": title, "status": float64(status), "code": code, "detail": detail,
	}
}

func TestHandlerAdaptsEveryRequestToTheExistingAPI(t *testing.T) {
	notFound := problem(404, "Not Found", "not_found", "The requested path does not exist.")
	divisionByZero := problem(422, "Unprocessable Content", "division_by_zero", "Cannot divide by zero.")
	cases := []struct {
		name, method, path, body string
		status                   int
		mediaType                string
		want                     map[string]any
	}{
		{"calculation", http.MethodPost, "/api/v1/divide", `{"a":"129.99","b":"4"}`, 200, jsonType, map[string]any{"result": "32.4975"}},
		{"health", http.MethodGet, "/api/v1/health", "", 200, jsonType, map[string]any{"status": "ok"}},
		{"input error", http.MethodPost, "/api/v1/divide", `{"a":"1","b":"0"}`, 422, problemType, divisionByZero},
		{"unknown API path", http.MethodGet, "/api/v1/unknown", "", 404, problemType, notFound},
		{"API root", http.MethodGet, "/api/", "", 404, problemType, notFound},
		{"site root", http.MethodGet, "/", "", 404, problemType, notFound},
		{"non-API path", http.MethodGet, "/history", "", 404, problemType, notFound},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := call(tc.method, tc.path, tc.body)
			if got.Code != tc.status {
				t.Errorf("got status %d, want %d (body %s)", got.Code, tc.status, got.Body)
			}
			if mediaType, _, _ := mime.ParseMediaType(got.Header().Get("Content-Type")); mediaType != tc.mediaType {
				t.Errorf("got Content-Type %q, want %q", got.Header().Get("Content-Type"), tc.mediaType)
			}
			var body map[string]any
			if err := json.Unmarshal(got.Body.Bytes(), &body); err != nil {
				t.Fatalf("the body %q is not a JSON object: %v", got.Body, err)
			}
			if !reflect.DeepEqual(body, tc.want) {
				t.Errorf("got body %s, want %v", got.Body, tc.want)
			}
		})
	}
}

func TestHandlerSendsTheSecurityHeadersOfTheAPI(t *testing.T) {
	cases := []struct{ name, method, path, body string }{
		{"calculation", http.MethodPost, "/api/v1/add", `{"a":"0.1","b":"0.2"}`},
		{"path that does not exist", http.MethodGet, "/history", ""},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			header := call(tc.method, tc.path, tc.body).Header()
			if got := header.Get("X-Content-Type-Options"); got != "nosniff" {
				t.Errorf("X-Content-Type-Options: got %q, want nosniff", got)
			}
			for _, name := range []string{"Content-Security-Policy", "X-Request-ID"} {
				if header.Get(name) == "" {
					t.Errorf("no %s header", name)
				}
			}
		})
	}
}
