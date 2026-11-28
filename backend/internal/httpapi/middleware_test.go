package httpapi_test

import (
	"bytes"
	"go/parser"
	"go/token"
	"log/slog"
	"net/http"
	"os"
	"strconv"
	"strings"
	"testing"

	"github.com/RicottaM/tally-calculator/backend/internal/httpapi"
)

const calculatorPackage = "github.com/RicottaM/tally-calculator/backend/internal/calculator"

func TestEveryResponseCarriesARequestIDAndSecurityHeaders(t *testing.T) {
	api := newAPI(t)
	cases := []struct {
		name    string
		handler http.Handler
		req     request
	}{
		{"success", api, post("/api/v1/add", `{"a":"1","b":"2"}`)},
		{"health", api, get("/api/v1/health")},
		{"domain error", api, post("/api/v1/divide", `{"a":"1","b":"0"}`)},
		{"unknown path", api, get("/api/v1/unknown")},
		{"wrong method", api, get("/api/v1/add")},
		{"oversized body", api, post("/api/v1/add", paddedBody(1025))},
		{"panic", stack(t, slog.New(slog.DiscardHandler), panicking), get("/")},
	}
	seen := map[string]string{}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			header := send(t, tc.handler, tc.req).header
			id := header.Get("X-Request-ID")
			if id == "" {
				t.Error("no X-Request-ID header")
			}
			if other, duplicate := seen[id]; duplicate {
				t.Errorf("request ID %q was already used by %q", id, other)
			}
			seen[id] = tc.name

			policy := header.Get("Content-Security-Policy")
			if !strings.Contains(policy, "'self'") {
				t.Errorf("Content-Security-Policy %q does not allow the embedded frontend's own origin", policy)
			}
			if strings.Contains(policy, "'unsafe-eval'") || strings.Contains(policy, "*") {
				t.Errorf("Content-Security-Policy %q is too permissive", policy)
			}
			if got := header.Get("X-Content-Type-Options"); got != "nosniff" {
				t.Errorf("X-Content-Type-Options: got %q, want nosniff", got)
			}
			if header.Get("Referrer-Policy") == "" {
				t.Error("no Referrer-Policy header")
			}
			if header.Get("X-Frame-Options") != "DENY" && !strings.Contains(policy, "frame-ancestors 'none'") {
				t.Error("framing is not restricted by X-Frame-Options: DENY or frame-ancestors 'none'")
			}
			if got := header.Get("Cache-Control"); !strings.Contains(got, "no-store") {
				t.Errorf("Cache-Control: got %q, want no-store", got)
			}
		})
	}
}

func TestEachRequestIsLoggedOnceWithMethodPathStatusDurationAndRequestID(t *testing.T) {
	cases := []struct {
		name   string
		req    request
		status int
		code   string
	}{
		{"success", post("/api/v1/add", `{"a":"1","b":"2"}`), 200, ""},
		{"domain error", post("/api/v1/divide", `{"a":"1","b":"0"}`), 422, "division_by_zero"},
		{"unknown path", get("/api/v1/unknown"), 404, "not_found"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			var logs bytes.Buffer
			got := send(t, httpapi.NewHandler(defaultConfig(t), jsonLogger(&logs), noFrontend), tc.req)

			var requestLines []map[string]any
			codeLogged := tc.code == ""
			for _, line := range logLines(t, &logs) {
				if _, isRequestLine := line["status"]; isRequestLine {
					requestLines = append(requestLines, line)
				}
				codeLogged = codeLogged || line["code"] == tc.code
			}
			if len(requestLines) != 1 {
				t.Fatalf("got %d request log lines, want 1:\n%s", len(requestLines), logs.String())
			}
			line := requestLines[0]
			want := map[string]any{
				"method":     tc.req.method,
				"path":       tc.req.path,
				"status":     float64(tc.status),
				"request_id": got.header.Get("X-Request-ID"),
			}
			for key, value := range want {
				if line[key] != value {
					t.Errorf("log field %s: got %v, want %v", key, line[key], value)
				}
			}
			if _, timed := line["duration"]; !timed {
				t.Errorf("the request log line has no duration: %v", line)
			}
			if !codeLogged {
				t.Errorf("no log line records the code %q:\n%s", tc.code, logs.String())
			}
		})
	}
}

func TestHTTPLayerImportsOnlyTheStandardLibraryAndTheCalculator(t *testing.T) {
	entries, err := os.ReadDir(".")
	if err != nil {
		t.Fatalf("listing the package directory: %v", err)
	}
	sources := 0
	for _, entry := range entries {
		name := entry.Name()
		if entry.IsDir() || !strings.HasSuffix(name, ".go") || strings.HasSuffix(name, "_test.go") {
			continue
		}
		sources++
		file, err := parser.ParseFile(token.NewFileSet(), name, nil, parser.ImportsOnly)
		if err != nil {
			t.Fatalf("parsing %s: %v", name, err)
		}
		for _, spec := range file.Imports {
			imported, _ := strconv.Unquote(spec.Path.Value)
			root, _, _ := strings.Cut(imported, "/")
			if strings.Contains(root, ".") && imported != calculatorPackage {
				t.Errorf("%s imports %q; routing and logging must use the standard library", name, imported)
			}
		}
	}
	if sources == 0 {
		t.Fatal("the httpapi package has no source files")
	}
}
