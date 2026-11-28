package httpapi

import (
	"bytes"
	"encoding/json"
	"errors"
	"io"
	"mime"
	"net/http"
	"slices"
)

const jsonMediaType = "application/json"

func decodeFields(w http.ResponseWriter, r *http.Request, maxBytes int64, names []string) ([]string, error) {
	mediaType, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if err != nil || mediaType != jsonMediaType {
		return nil, errUnsupportedMediaType
	}
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, maxBytes))
	var tooLarge *http.MaxBytesError
	if errors.As(err, &tooLarge) {
		return nil, payloadTooLargeError{limit: maxBytes}
	}
	if err != nil {
		return nil, errMalformedRequest
	}
	fields, err := readObject(json.NewDecoder(bytes.NewReader(body)), names)
	if err != nil {
		return nil, errMalformedRequest
	}
	values := make([]string, len(names))
	for i, name := range names {
		values[i] = fields[name]
	}
	return values, nil
}

func readObject(decoder *json.Decoder, names []string) (map[string]string, error) {
	if err := expect(decoder, json.Delim('{')); err != nil {
		return nil, err
	}
	fields := map[string]string{}
	for decoder.More() {
		name, err := readString(decoder)
		if err != nil {
			return nil, err
		}
		if _, repeated := fields[name]; repeated || !slices.Contains(names, name) {
			return nil, errMalformedRequest
		}
		if fields[name], err = readString(decoder); err != nil {
			return nil, err
		}
	}
	if err := expect(decoder, json.Delim('}')); err != nil {
		return nil, err
	}
	if _, err := decoder.Token(); !errors.Is(err, io.EOF) {
		return nil, errMalformedRequest
	}
	if len(fields) != len(names) {
		return nil, errMalformedRequest
	}
	return fields, nil
}

func readString(decoder *json.Decoder) (string, error) {
	token, err := decoder.Token()
	if err != nil {
		return "", err
	}
	text, isString := token.(string)
	if !isString {
		return "", errMalformedRequest
	}
	return text, nil
}

func expect(decoder *json.Decoder, want json.Delim) error {
	token, err := decoder.Token()
	if err != nil {
		return err
	}
	if token != want {
		return errMalformedRequest
	}
	return nil
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	if w.Header().Get("Content-Type") == "" {
		w.Header().Set("Content-Type", jsonMediaType)
	}
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(body)
}
