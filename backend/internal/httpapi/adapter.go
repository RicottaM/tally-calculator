package httpapi

import (
	"log/slog"
	"net/http"
)

type HandlerFunc func(w http.ResponseWriter, r *http.Request) error

func Adapt(logger *slog.Logger, handler HandlerFunc) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if err := handler(w, r); err != nil {
			respondWithError(w, r, logger, err)
		}
	})
}

func respondWithError(w http.ResponseWriter, r *http.Request, logger *slog.Logger, err error, details ...any) {
	failure := problemFor(err)
	state := stateOf(r.Context())
	state.code = failure.Code
	if failure.Status >= http.StatusInternalServerError {
		attributes := append([]any{"code", failure.Code, "request_id", state.id, "error", err.Error()}, details...)
		logger.ErrorContext(r.Context(), "request failed", attributes...)
	}
	w.Header().Set("Content-Type", problemMediaType)
	writeJSON(w, failure.Status, failure)
}
