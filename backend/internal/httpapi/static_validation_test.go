package httpapi_test

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestAnUnchangedFrontendFileIsNotSentAgain(t *testing.T) {
	site := newSite(t, frontend)
	for _, path := range []string{"/", "/theme.js", scriptAsset} {
		t.Run(path, func(t *testing.T) {
			validator := send(t, site, get(path)).header.Get("ETag")
			if validator == "" {
				t.Fatalf("no ETag header on %s", path)
			}
			again := httptest.NewRequest(http.MethodGet, path, nil)
			again.Header.Set("If-None-Match", validator)
			recorder := httptest.NewRecorder()
			site.ServeHTTP(recorder, again)
			if recorder.Code != http.StatusNotModified || recorder.Body.Len() != 0 {
				t.Errorf("got status %d with %d bytes, want 304 with no body", recorder.Code, recorder.Body.Len())
			}
		})
	}
}
