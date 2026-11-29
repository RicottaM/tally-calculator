package httpapi

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"io/fs"
	"net/http"
	"path"
	"strconv"
	"strings"
	"time"
)

const (
	indexFile      = "index.html"
	hashedFiles    = "assets/"
	hiddenPrefix   = "."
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
		if strings.HasPrefix(path.Base(name), hiddenPrefix) {
			return errNotFound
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
		w.Header().Set("ETag", validatorOf(content))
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

func validatorOf(content []byte) string {
	sum := sha256.Sum256(content)
	return strconv.Quote(hex.EncodeToString(sum[:8]))
}

func cachePolicyOf(name string) string {
	if strings.HasPrefix(name, hashedFiles) {
		return cacheForAYear
	}
	return alwaysValidate
}
