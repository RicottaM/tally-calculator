package httpapi

import (
	"encoding/json"
	"errors"
	"io"
	"mime"
	"net/http"
)

const jsonMediaType = "application/json"

func decodeJSON(w http.ResponseWriter, r *http.Request, maxBytes int64, target any) error {
	mediaType, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if err != nil || mediaType != jsonMediaType {
		return errUnsupportedMediaType
	}
	if r.ContentLength > maxBytes {
		return errPayloadTooLarge
	}
	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBytes))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(target); err != nil {
		return decodingError(err)
	}
	if err := decoder.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		return decodingError(err)
	}
	return nil
}

func decodingError(err error) error {
	var tooLarge *http.MaxBytesError
	if errors.As(err, &tooLarge) {
		return errPayloadTooLarge
	}
	return errMalformedRequest
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	if w.Header().Get("Content-Type") == "" {
		w.Header().Set("Content-Type", jsonMediaType)
	}
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(body)
}
