package httpapi_test

import (
	"net/http"
	"strings"
	"testing"
	"time"

	"github.com/RicottaM/tally-calculator/backend/internal/httpapi"
)

func TestLoadConfigReadsTheEnvironmentWithSafeDefaults(t *testing.T) {
	cases := []struct {
		name     string
		env      map[string]string
		wantPort int
		wantMax  int64
		wantErr  string
	}{
		{name: "defaults", wantPort: 8080, wantMax: 1024},
		{name: "port", env: map[string]string{"PORT": "9090"}, wantPort: 9090, wantMax: 1024},
		{name: "body limit", env: map[string]string{"MAX_BODY_BYTES": "2048"}, wantPort: 8080, wantMax: 2048},
		{name: "port is not a number", env: map[string]string{"PORT": "abc"}, wantErr: "PORT"},
		{name: "port is fractional", env: map[string]string{"PORT": "80.5"}, wantErr: "PORT"},
		{name: "port is negative", env: map[string]string{"PORT": "-1"}, wantErr: "PORT"},
		{name: "port is zero", env: map[string]string{"PORT": "0"}, wantErr: "PORT"},
		{name: "port is above 65535", env: map[string]string{"PORT": "70000"}, wantErr: "PORT"},
		{name: "body limit is not a number", env: map[string]string{"MAX_BODY_BYTES": "1k"}, wantErr: "MAX_BODY_BYTES"},
		{name: "body limit is zero", env: map[string]string{"MAX_BODY_BYTES": "0"}, wantErr: "MAX_BODY_BYTES"},
		{name: "body limit is negative", env: map[string]string{"MAX_BODY_BYTES": "-5"}, wantErr: "MAX_BODY_BYTES"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			cfg, err := httpapi.LoadConfig(func(key string) string { return tc.env[key] })
			if tc.wantErr != "" {
				if err == nil || !strings.Contains(err.Error(), tc.wantErr) {
					t.Fatalf("got config %+v and error %v, want an error naming %s", cfg, err, tc.wantErr)
				}
				return
			}
			if err != nil {
				t.Fatalf("got error %v, want a valid configuration", err)
			}
			if cfg.Port != tc.wantPort || cfg.MaxBodyBytes != tc.wantMax {
				t.Errorf("got port %d and body limit %d, want %d and %d", cfg.Port, cfg.MaxBodyBytes, tc.wantPort, tc.wantMax)
			}
		})
	}
}

func TestNewServerSetsTheAddressTheHandlerAndEveryTimeout(t *testing.T) {
	cfg := defaultConfig(t)
	cfg.Port = 9191
	handler := http.NotFoundHandler()
	server := httpapi.NewServer(cfg, handler)

	if server.Addr != ":9191" {
		t.Errorf("got address %q, want :9191", server.Addr)
	}
	if server.Handler == nil {
		t.Error("the server has no handler")
	}
	timeouts := map[string]time.Duration{
		"read":        server.ReadTimeout,
		"read header": server.ReadHeaderTimeout,
		"write":       server.WriteTimeout,
		"idle":        server.IdleTimeout,
	}
	for name, timeout := range timeouts {
		if timeout <= 0 {
			t.Errorf("the %s timeout is not set", name)
		}
	}
}
