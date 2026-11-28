package httpapi

import (
	"bytes"
	"io/fs"
	"net/http"
	"path"
	"strings"
	"time"
)

const (
	indexFile      = "index.html"
	hashedFiles    = "assets/"
	cacheForAYear  = "public, max-age=31536000, immutable"
	alwaysValidate = "no-cache"
)

var contentTypes = map[string]string{
	".html":  "text/html; charset=utf-8",
	".js":    "text/javascript; charset=utf-8",
	".css":   "text/css; charset=utf-8",
	".svg":   "image/svg+xml",
	".woff":  "font/woff",
	".woff2": "font/woff2",
}

func static(frontend fs.FS) HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) error {
		name := strings.TrimPrefix(r.URL.Path, "/")
		if name == "" {
			name = indexFile
		}
		content, err := fs.ReadFile(frontend, name)
		if err != nil {
			return errNotFound
		}
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			w.Header().Set("Allow", "GET, HEAD")
			return errMethodNotAllowed
		}
		w.Header().Set("Content-Type", contentTypeOf(name))
		w.Header().Set("Cache-Control", cachePolicyOf(name))
		http.ServeContent(w, r, name, time.Time{}, bytes.NewReader(content))
		return nil
	}
}

func contentTypeOf(name string) string {
	if contentType, known := contentTypes[path.Ext(name)]; known {
		return contentType
	}
	return "application/octet-stream"
}

func cachePolicyOf(name string) string {
	if strings.HasPrefix(name, hashedFiles) {
		return cacheForAYear
	}
	return alwaysValidate
}
