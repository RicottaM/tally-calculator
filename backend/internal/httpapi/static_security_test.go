package httpapi_test

import (
	"strings"
	"testing"
)

func TestFrontendResponsesCarryTheSecurityHeadersAndATightContentSecurityPolicy(t *testing.T) {
	site := newSite(t, frontend)
	for _, path := range []string{"/", "/theme.js", scriptAsset, fontAsset} {
		t.Run(path, func(t *testing.T) {
			header := send(t, site, get(path)).header
			for _, name := range []string{"X-Request-ID", "Referrer-Policy"} {
				if header.Get(name) == "" {
					t.Errorf("no %s header", name)
				}
			}
			if got := header.Get("X-Content-Type-Options"); got != "nosniff" {
				t.Errorf("X-Content-Type-Options: got %q, want nosniff", got)
			}
			assertPolicyFitsTheApp(t, header.Get("Content-Security-Policy"))
		})
	}
}

func assertPolicyFitsTheApp(t *testing.T, policy string) {
	t.Helper()
	directives := map[string]string{}
	for _, directive := range strings.Split(policy, ";") {
		name, sources, _ := strings.Cut(strings.TrimSpace(directive), " ")
		directives[name] = sources
	}
	for _, name := range []string{"script-src", "style-src", "font-src", "img-src", "connect-src"} {
		sources, set := directives[name]
		if !set {
			sources = directives["default-src"]
		}
		if !strings.Contains(sources, "'self'") {
			t.Errorf("%s %q does not allow the app's own origin (policy %q)", name, sources, policy)
		}
	}
	for name, sources := range directives {
		if name != "style-src-elem" && strings.Contains(sources, "'unsafe-inline'") {
			t.Errorf("%s %q allows inline content; only style elements may be inline", name, sources)
		}
	}
	if fallback := directives["default-src"]; fallback != "'none'" && fallback != "'self'" {
		t.Errorf("default-src: got %q, want 'none' or 'self'", fallback)
	}
	if directives["frame-ancestors"] != "'none'" {
		t.Errorf("frame-ancestors: got %q, want 'none'", directives["frame-ancestors"])
	}
	for _, loose := range []string{"*", "'unsafe-eval'", "http:", "https:", "//"} {
		if strings.Contains(policy, loose) {
			t.Errorf("Content-Security-Policy %q is too permissive: it contains %s", policy, loose)
		}
	}
}
