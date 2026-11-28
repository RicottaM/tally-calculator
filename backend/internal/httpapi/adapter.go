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

func respondWithError(w http.ResponseWriter, r *http.Request, logger *slog.Logger, err error) {
	failure := problemFor(err)
	attributes := []any{"code", failure.Code, "request_id", requestID(r.Context())}
	if failure.Status >= http.StatusInternalServerError {
		logger.ErrorContext(r.Context(), "request failed", append(attributes, "error", err.Error())...)
	} else {
		logger.InfoContext(r.Context(), "request rejected", attributes...)
	}
	w.Header().Set("Content-Type", problemMediaType)
	writeJSON(w, failure.Status, failure)
}
