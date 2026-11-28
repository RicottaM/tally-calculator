package httpapi_test

import (
	"bytes"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"github.com/RicottaM/tally-calculator/backend/internal/calculator"
	"github.com/RicottaM/tally-calculator/backend/internal/httpapi"
)

var errInternal = &os.PathError{Op: "open", Path: "/srv/tally/internal/secret.go", Err: errors.New("permission denied")}

func stack(t *testing.T, logger *slog.Logger, handler httpapi.HandlerFunc) http.Handler {
	t.Helper()
	return httpapi.Middleware(defaultConfig(t), logger)(httpapi.Adapt(logger, handler))
}

func failingWith(err error) httpapi.HandlerFunc {
	return func(http.ResponseWriter, *http.Request) error { return err }
}

func panicking(http.ResponseWriter, *http.Request) error {
	panic(errInternal)
}

func TestAdapterTurnsEveryReturnedErrorIntoItsContractProblem(t *testing.T) {
	cases := []struct {
		name string
		err  error
		code string
	}{
		{"invalid operand", calculator.ErrInvalidOperand, "invalid_operand"},
		{"invalid exponent", calculator.ErrInvalidExponent, "invalid_exponent"},
		{"division by zero", calculator.ErrDivisionByZero, "division_by_zero"},
		{"negative square root", calculator.ErrNegativeSquareRoot, "negative_square_root"},
		{"result out of range", calculator.ErrResultOutOfRange, "result_out_of_range"},
		{"wrapped domain error", fmt.Errorf("dividing: %w", calculator.ErrDivisionByZero), "division_by_zero"},
		{"unexpected error", errInternal, "internal_error"},
		{"wrapped unexpected error", fmt.Errorf("reading state: %w", errInternal), "internal_error"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			handler := httpapi.Adapt(slog.New(slog.DiscardHandler), failingWith(tc.err))
			assertProblem(t, send(t, handler, get("/")), tc.code)
		})
	}
}

func TestErrorResponsesNeverContainInternalDetails(t *testing.T) {
	discard := slog.New(slog.DiscardHandler)
	api := newAPI(t)
	cases := []struct {
		name    string
		handler http.Handler
		req     request
	}{
		{"returned error", stack(t, discard, failingWith(fmt.Errorf("loading: %w", errInternal))), get("/")},
		{"panic", stack(t, discard, panicking), get("/")},
		{"JSON syntax error", api, post("/api/v1/add", `{"a":`)},
		{"JSON type error", api, post("/api/v1/add", `{"a":1,"b":[]}`)},
		{"unknown JSON field", api, post("/api/v1/add", `{"a":"1","b":"2","secret":"3"}`)},
		{"oversized body", api, post("/api/v1/add", paddedBody(4096))},
		{"unparsable operand", api, post("/api/v1/add", `{"a":"1e3","b":"NaN"}`)},
	}
	forbidden := []string{
		"secret", ".go", "permission denied", "PathError", "goroutine", "runtime", "panic",
		"json:", "invalid character", "unmarshal", "unknown field", "unexpected EOF", "http:",
		"shopspring", "calculator", "httpapi", "NaN", "1e3",
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := send(t, tc.handler, tc.req)
			if got.status < 400 {
				t.Fatalf("got status %d, want an error", got.status)
			}
			visible := fmt.Sprint(got.header) + string(got.body)
			for _, detail := range forbidden {
				if strings.Contains(visible, detail) {
					t.Errorf("the response exposes %q: %s", detail, visible)
				}
			}
		})
	}
}

func TestPanicInAHandlerYieldsAJSON500AndTheServerKeepsServing(t *testing.T) {
	var logs bytes.Buffer
	server := httptest.NewServer(stack(t, jsonLogger(&logs), func(w http.ResponseWriter, r *http.Request) error {
		if r.URL.Path == "/panic" {
			panic(errInternal)
		}
		w.WriteHeader(http.StatusNoContent)
		return nil
	}))
	defer server.Close()

	fetch := func(path string) reply {
		response, err := server.Client().Get(server.URL + path)
		if err != nil {
			t.Fatalf("GET %s: the connection was dropped: %v", path, err)
		}
		return readReply(t, response)
	}

	failed := fetch("/panic")
	assertProblem(t, failed, "internal_error")
	if after := fetch("/ok"); after.status != http.StatusNoContent {
		t.Errorf("request after the panic: got status %d, want 204", after.status)
	}

	server.Close()
	requestID := failed.header.Get("X-Request-ID")
	if requestID == "" {
		t.Fatal("the panic response has no X-Request-ID header")
	}
	for _, line := range logLines(t, &logs) {
		if line["level"] == "ERROR" && line["request_id"] == requestID {
			return
		}
	}
	t.Errorf("no ERROR log line carries request_id %q:\n%s", requestID, logs.String())
}
