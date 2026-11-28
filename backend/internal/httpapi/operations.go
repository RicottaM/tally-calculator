package httpapi

import "net/http"

type result struct {
	Result string `json:"result"`
}

type operation func(operands []string) (string, error)

func binary(calculate func(first, second string) (string, error)) operation {
	return func(operands []string) (string, error) {
		return calculate(operands[0], operands[1])
	}
}

func unary(calculate func(value string) (string, error)) operation {
	return func(operands []string) (string, error) {
		return calculate(operands[0])
	}
}

func (api *api) operation(calculate operation, fields ...string) HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) error {
		operands, err := decodeFields(w, r, api.cfg.MaxBodyBytes, fields)
		if err != nil {
			return err
		}
		value, err := calculate(operands)
		if err != nil {
			return err
		}
		writeJSON(w, http.StatusOK, result{Result: value})
		return nil
	}
}
