package httpapi

import "net/http"

type result struct {
	Result string `json:"result"`
}

func (api *api) binary(calculate func(first, second string) (string, error), first, second string) HandlerFunc {
	return api.operation([]string{first, second}, func(operands []string) (string, error) {
		return calculate(operands[0], operands[1])
	})
}

func (api *api) unary(calculate func(value string) (string, error), field string) HandlerFunc {
	return api.operation([]string{field}, func(operands []string) (string, error) {
		return calculate(operands[0])
	})
}

func (api *api) operation(fields []string, calculate func(operands []string) (string, error)) HandlerFunc {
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
