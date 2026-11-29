package httpapi_test

import (
	"io/fs"
	"log/slog"
	"mime"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/RicottaM/tally-calculator/backend/internal/httpapi"
)

const (
	scriptAsset = "/assets/index-BthGax8N.js"
	styleAsset  = "/assets/index-BIaBx2_I.css"
	fontAsset   = "/assets/ibm-plex-mono-latin-400-normal-CYLoc0-x.woff2"
	oneYear     = 31536000
)

var (
	maxAge   = regexp.MustCompile(`max-age=(\d+)`)
	frontend = fstest.MapFS{
		"index.html":    {Data: []byte("<!doctype html><title>Tally</title>")},
		".gitkeep":      {Data: []byte{}},
		"theme.js":      {Data: []byte("document.documentElement.dataset.theme = 'light'")},
		"favicon.svg":   {Data: []byte(`<svg xmlns="http://www.w3.org/2000/svg"/>`)},
		scriptAsset[1:]: {Data: []byte("console.log('tally')")},
		styleAsset[1:]:  {Data: []byte("body{margin:0}")},
		fontAsset[1:]:   {Data: []byte("wOF2")},
	}
)

func newSite(t *testing.T, files fs.FS) http.Handler {
	t.Helper()
	return httpapi.NewHandler(defaultConfig(t), slog.New(slog.DiscardHandler), files)
}

func TestFrontendFilesAreServedWithTheirContentTypeAndCachePolicy(t *testing.T) {
	cases := []struct {
		path, file, mediaType string
		hashed                bool
	}{
		{"/", "index.html", "text/html", false},
		{"/theme.js", "theme.js", "text/javascript", false},
		{"/favicon.svg", "favicon.svg", "image/svg+xml", false},
		{scriptAsset, scriptAsset[1:], "text/javascript", true},
		{styleAsset, styleAsset[1:], "text/css", true},
		{fontAsset, fontAsset[1:], "font/woff2", true},
	}
	site := newSite(t, frontend)
	for _, tc := range cases {
		for _, method := range []string{http.MethodGet, http.MethodHead} {
			t.Run(method+" "+tc.path, func(t *testing.T) {
				got := send(t, site, request{method: method, path: tc.path})
				if got.status != http.StatusOK {
					t.Fatalf("got status %d, want 200 (body %s)", got.status, got.body)
				}
				if gotType, _, _ := mime.ParseMediaType(got.header.Get("Content-Type")); gotType != tc.mediaType {
					t.Errorf("got Content-Type %q, want %q", got.header.Get("Content-Type"), tc.mediaType)
				}
				want := string(frontend[tc.file].Data)
				if method == http.MethodHead {
					want = ""
				}
				if string(got.body) != want {
					t.Errorf("got body %q, want %q", got.body, want)
				}
				assertCachePolicy(t, got.header.Get("Cache-Control"), tc.hashed)
			})
		}
	}
}

func assertCachePolicy(t *testing.T, cacheControl string, hashed bool) {
	t.Helper()
	seconds := 0
	if match := maxAge.FindStringSubmatch(cacheControl); match != nil {
		seconds, _ = strconv.Atoi(match[1])
	}
	immutable := strings.Contains(cacheControl, "immutable")
	revalidated := strings.Contains(cacheControl, "no-cache") || strings.Contains(cacheControl, "no-store")
	if hashed && (!immutable || seconds < oneYear || revalidated) {
		t.Errorf("Cache-Control: got %q, want immutable with max-age of at least %d", cacheControl, oneYear)
	}
	if !hashed && (immutable || seconds > 0 || !revalidated) {
		t.Errorf("Cache-Control: got %q, want no-cache or no-store and no lifetime", cacheControl)
	}
}

func TestRequestsOutsideTheFrontendFilesGetTheJSONErrorFormat(t *testing.T) {
	root := t.TempDir()
	public := filepath.Join(root, "public")
	if err := os.Mkdir(public, 0o755); err != nil {
		t.Fatalf("creating the frontend directory: %v", err)
	}
	for _, name := range []string{"secret.txt", "public/index.html"} {
		if err := os.WriteFile(filepath.Join(root, name), []byte("content"), 0o600); err != nil {
			t.Fatalf("writing %s: %v", name, err)
		}
	}
	site, onDisk, empty := newSite(t, frontend), newSite(t, os.DirFS(public)), newSite(t, noFrontend)
	form := request{http.MethodPost, "/", "application/x-www-form-urlencoded", "a=1"}
	cases := []struct {
		name    string
		handler http.Handler
		req     request
		code    string
	}{
		{"unknown API path", site, get("/api/v1/unknown"), "not_found"},
		{"API root", site, get("/api"), "not_found"},
		{"frontend file name under the API", site, get("/api/index.html"), "not_found"},
		{"unknown asset", site, get("/assets/index-00000000.js"), "not_found"},
		{"unknown page is not a client-side route", site, get("/history"), "not_found"},
		{"directory listing", site, get("/assets/"), "not_found"},
		{"hidden file", site, get("/.gitkeep"), "not_found"},
		{"root of an empty frontend", empty, get("/"), "not_found"},
		{"asset of an empty frontend", empty, get(scriptAsset), "not_found"},
		{"parent directory", onDisk, get("/../secret.txt"), "not_found"},
		{"nested parent directory", onDisk, get("/assets/../../secret.txt"), "not_found"},
		{"encoded parent directory", onDisk, get("/%2e%2e/secret.txt"), "not_found"},
		{"POST to the page", site, form, "method_not_allowed"},
		{"PUT to a root file", site, request{method: http.MethodPut, path: "/theme.js"}, "method_not_allowed"},
		{"DELETE of an asset", site, request{method: http.MethodDelete, path: scriptAsset}, "method_not_allowed"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			assertProblem(t, send(t, tc.handler, tc.req), tc.code)
		})
	}
}
