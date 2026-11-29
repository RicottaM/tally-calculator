package httpapi_test

import (
	"io"
	"log/slog"
	"net/http"
	"strings"
	"testing"

	"github.com/RicottaM/tally-calculator/backend/internal/httpapi"
)

var operationPaths = []string{
	"/api/v1/add", "/api/v1/subtract", "/api/v1/multiply", "/api/v1/divide",
	"/api/v1/power", "/api/v1/sqrt", "/api/v1/percent",
}

func TestEndpointsReturnTheContractSuccessExamples(t *testing.T) {
	cases := []struct {
		name string
		req  request
		want map[string]any
	}{
		{"add", post("/api/v1/add", `{"a":"0.1","b":"0.2"}`), map[string]any{"result": "0.3"}},
		{"subtract", post("/api/v1/subtract", `{"a":"1240","b":"310"}`), map[string]any{"result": "930"}},
		{"multiply", post("/api/v1/multiply", `{"a":"19.99","b":"3"}`), map[string]any{"result": "59.97"}},
		{"divide", post("/api/v1/divide", `{"a":"129.99","b":"4"}`), map[string]any{"result": "32.4975"}},
		{"power", post("/api/v1/power", `{"base":"2","exponent":"10"}`), map[string]any{"result": "1024"}},
		{"sqrt", post("/api/v1/sqrt", `{"value":"2"}`), map[string]any{"result": "1.4142135623730950488"}},
		{"percent", post("/api/v1/percent", `{"value":"20"}`), map[string]any{"result": "0.2"}},
		{"health", get("/api/v1/health"), map[string]any{"status": "ok"}},
	}
	api := newAPI(t)
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			assertJSON(t, send(t, api, tc.req), tc.want)
		})
	}
}

func TestEndpointsReturnTheContractErrorForEveryCode(t *testing.T) {
	text := func(path, body string) request { return request{http.MethodPost, path, "text/plain", body} }
	oversized := strings.Repeat("x", 2000)
	cases := []struct {
		name string
		req  request
		code string
	}{
		{"unknown path", get("/api/v1/unknown"), "not_found"},
		{"unknown version", post("/api/v2/add", `{"a":"1","b":"2"}`), "not_found"},
		{"path with dot segments", get("/api/v1/../x"), "not_found"},
		{"path with a doubled slash", post("/api/v1//add", `{"a":"1","b":"2"}`), "not_found"},
		{"health with POST", post("/api/v1/health", `{}`), "method_not_allowed"},
		{"wrong method wins over wrong media type", request{http.MethodPut, "/api/v1/add", "text/plain", "1+2"}, "method_not_allowed"},
		{"missing content type", request{http.MethodPost, "/api/v1/add", "", `{"a":"1","b":"2"}`}, "unsupported_media_type"},
		{"wrong media type wins over size", text("/api/v1/add", oversized), "unsupported_media_type"},
		{"size wins over malformed JSON", post("/api/v1/add", oversized), "payload_too_large"},
		{"empty body", post("/api/v1/add", ``), "malformed_request"},
		{"truncated JSON", post("/api/v1/add", `{"a":"1",`), "malformed_request"},
		{"array instead of object", post("/api/v1/add", `["1","2"]`), "malformed_request"},
		{"null instead of object", post("/api/v1/add", `null`), "malformed_request"},
		{"unknown field", post("/api/v1/add", `{"a":"1","b":"2","c":"3"}`), "malformed_request"},
		{"missing field", post("/api/v1/add", `{"a":"1"}`), "malformed_request"},
		{"fields of another endpoint", post("/api/v1/sqrt", `{"a":"1","b":"2"}`), "malformed_request"},
		{"number instead of string", post("/api/v1/add", `{"a":1,"b":"2"}`), "malformed_request"},
		{"null field", post("/api/v1/percent", `{"value":null}`), "malformed_request"},
		{"trailing object", post("/api/v1/add", `{"a":"1","b":"2"}{}`), "malformed_request"},
		{"trailing text", post("/api/v1/add", `{"a":"1","b":"2"} x`), "malformed_request"},
		{"field names in another case", post("/api/v1/add", `{"A":"1","B":"2"}`), "malformed_request"},
		{"repeated field", post("/api/v1/add", `{"a":"1","a":"5","b":"2"}`), "malformed_request"},
		{"missing field wins over invalid operand", post("/api/v1/add", `{"a":"abc"}`), "malformed_request"},
		{"exponent notation", post("/api/v1/add", `{"a":"1e3","b":"2"}`), "invalid_operand"},
		{"leading plus", post("/api/v1/subtract", `{"a":"+5","b":"2"}`), "invalid_operand"},
		{"no integer digits", post("/api/v1/multiply", `{"a":".5","b":"2"}`), "invalid_operand"},
		{"empty string", post("/api/v1/divide", `{"a":"1","b":""}`), "invalid_operand"},
		{"whitespace", post("/api/v1/sqrt", `{"value":" 4"}`), "invalid_operand"},
		{"21 integer digits", post("/api/v1/percent", `{"value":"`+maxInteger+`9"}`), "invalid_operand"},
		{"21 decimal digits", post("/api/v1/add", `{"a":"1","b":"0.000000000000000000001"}`), "invalid_operand"},
		{"over-long operand", post("/api/v1/add", `{"a":"`+strings.Repeat("9", 100)+`","b":"1"}`), "invalid_operand"},
		{"invalid operand wins over invalid exponent", post("/api/v1/power", `{"base":"x","exponent":"2.5"}`), "invalid_operand"},
		{"fractional exponent", post("/api/v1/power", `{"base":"2","exponent":"2.5"}`), "invalid_exponent"},
		{"exponent above 1000", post("/api/v1/power", `{"base":"2","exponent":"1001"}`), "invalid_exponent"},
		{"exponent below -1000", post("/api/v1/power", `{"base":"2","exponent":"-1001"}`), "invalid_exponent"},
		{"invalid exponent wins over division by zero", post("/api/v1/power", `{"base":"0","exponent":"-1001"}`), "invalid_exponent"},
		{"divide by zero", post("/api/v1/divide", `{"a":"1","b":"0"}`), "division_by_zero"},
		{"zero to a negative power", post("/api/v1/power", `{"base":"0","exponent":"-1"}`), "division_by_zero"},
		{"square root of a negative", post("/api/v1/sqrt", `{"value":"-4"}`), "negative_square_root"},
		{"add out of range", post("/api/v1/add", `{"a":"`+maxInteger+`","b":"1"}`), "result_out_of_range"},
		{"subtract out of range", post("/api/v1/subtract", `{"a":"-`+maxInteger+`","b":"1"}`), "result_out_of_range"},
		{"multiply out of range", post("/api/v1/multiply", `{"a":"`+maxInteger+`","b":"10"}`), "result_out_of_range"},
		{"divide out of range", post("/api/v1/divide", `{"a":"`+maxInteger+`","b":"0.1"}`), "result_out_of_range"},
		{"power out of range", post("/api/v1/power", `{"base":"10","exponent":"20"}`), "result_out_of_range"},
	}
	api := newAPI(t)
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			assertProblem(t, send(t, api, tc.req), tc.code)
		})
	}
}

func TestEveryOperationEndpointRejectsTheSharedRequestErrors(t *testing.T) {
	api := newAPI(t)
	for _, path := range operationPaths {
		cases := []struct {
			name string
			req  request
			code string
		}{
			{"GET", get(path), "method_not_allowed"},
			{"text/plain", request{http.MethodPost, path, "text/plain", `{}`}, "unsupported_media_type"},
			{"1025 bytes", post(path, paddedBody(1025)), "payload_too_large"},
			{"no fields", post(path, `{}`), "malformed_request"},
		}
		for _, tc := range cases {
			t.Run(path+" "+tc.name, func(t *testing.T) {
				assertProblem(t, send(t, api, tc.req), tc.code)
			})
		}
	}
}

func TestBodySizeLimit(t *testing.T) {
	t.Run("a body of exactly 1024 bytes is accepted", func(t *testing.T) {
		got := send(t, newAPI(t), post("/api/v1/add", paddedBody(1024)))
		assertJSON(t, got, map[string]any{"result": "3"})
	})
	t.Run("a body of 1025 bytes is rejected", func(t *testing.T) {
		got := send(t, newAPI(t), post("/api/v1/add", paddedBody(1025)))
		assertProblem(t, got, "payload_too_large")
	})
	t.Run("a body of unknown length is rejected once it passes the limit", func(t *testing.T) {
		stream := struct{ io.Reader }{strings.NewReader(paddedBody(1025))}
		got := sendBody(t, newAPI(t), post("/api/v1/add", ""), stream)
		assertProblem(t, got, "payload_too_large")
	})
	t.Run("size wins over syntax for a body of unknown length", func(t *testing.T) {
		stream := struct{ io.Reader }{strings.NewReader(strings.Repeat("x", 3000))}
		got := sendBody(t, newAPI(t), post("/api/v1/add", ""), stream)
		assertProblem(t, got, "payload_too_large")
	})
	t.Run("the limit comes from the configuration", func(t *testing.T) {
		cfg := defaultConfig(t)
		cfg.MaxBodyBytes = 64
		api := httpapi.NewHandler(cfg, slog.New(slog.DiscardHandler), noFrontend)
		if got := send(t, api, post("/api/v1/add", paddedBody(64))); got.status != http.StatusOK {
			t.Errorf("64 bytes with a limit of 64: got status %d, want 200", got.status)
		}
		if got := send(t, api, post("/api/v1/add", paddedBody(65))); got.status != http.StatusRequestEntityTooLarge {
			t.Errorf("65 bytes with a limit of 64: got status %d, want 413", got.status)
		}
	})
}

func paddedBody(size int) string {
	const head, tail = `{"a":"1",`, `"b":"2"}`
	return head + strings.Repeat(" ", size-len(head)-len(tail)) + tail
}
