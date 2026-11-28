package httpapi

import (
	"fmt"
	"log/slog"
	"net/http"
	"runtime/debug"
)

func recoverPanics(logger *slog.Logger) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			defer func() {
				if recovered := recover(); recovered != nil {
					respondWithError(w, r, logger, fmt.Errorf("panic: %v", recovered), "stack", string(debug.Stack()))
				}
			}()
			next.ServeHTTP(w, r)
		})
	}
}
