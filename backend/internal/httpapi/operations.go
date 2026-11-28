package httpapi

import "net/http"

type result struct {
	Result string `json:"result"`
}

type twoNumbers struct {
	A *string `json:"a"`
	B *string `json:"b"`
}

type powerOperands struct {
	Base     *string `json:"base"`
	Exponent *string `json:"exponent"`
}

type oneNumber struct {
	Value *string `json:"value"`
}

func (api *api) binary(operation func(a, b string) (string, error)) HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) error {
		var body twoNumbers
		if err := decodeJSON(w, r, api.cfg.MaxBodyBytes, &body); err != nil {
			return err
		}
		return respond(w, operation, body.A, body.B)
	}
}

func (api *api) power(operation func(base, exponent string) (string, error)) HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) error {
		var body powerOperands
		if err := decodeJSON(w, r, api.cfg.MaxBodyBytes, &body); err != nil {
			return err
		}
		return respond(w, operation, body.Base, body.Exponent)
	}
}

func (api *api) unary(operation func(value string) (string, error)) HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) error {
		var body oneNumber
		if err := decodeJSON(w, r, api.cfg.MaxBodyBytes, &body); err != nil {
			return err
		}
		single := func(value, _ string) (string, error) { return operation(value) }
		return respond(w, single, body.Value, body.Value)
	}
}

func respond(w http.ResponseWriter, operation func(first, second string) (string, error), first, second *string) error {
	if first == nil || second == nil {
		return errMalformedRequest
	}
	value, err := operation(*first, *second)
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusOK, result{Result: value})
	return nil
}
