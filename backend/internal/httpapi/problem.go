package httpapi

import (
	"errors"
	"fmt"
	"net/http"

	"github.com/RicottaM/tally-calculator/backend/internal/calculator"
)

const problemMediaType = "application/problem+json"

var (
	errNotFound             = errors.New("not found")
	errMethodNotAllowed     = errors.New("method not allowed")
	errUnsupportedMediaType = errors.New("unsupported media type")
	errMalformedRequest     = errors.New("malformed request")
)

type payloadTooLargeError struct {
	limit int64
}

func (payloadTooLargeError) Error() string {
	return "payload too large"
}

type problem struct {
	Type   string `json:"type"`
	Title  string `json:"title"`
	Status int    `json:"status"`
	Code   string `json:"code"`
	Detail string `json:"detail"`
}

var internalError = newProblem(http.StatusInternalServerError, "Internal Server Error", "internal_error", "Something went wrong. Try again.")

var problems = []struct {
	err     error
	problem problem
}{
	{errNotFound, newProblem(http.StatusNotFound, "Not Found", "not_found", "The requested path does not exist.")},
	{errMethodNotAllowed, newProblem(http.StatusMethodNotAllowed, "Method Not Allowed", "method_not_allowed", "This path does not support the request method.")},
	{errUnsupportedMediaType, newProblem(http.StatusUnsupportedMediaType, "Unsupported Media Type", "unsupported_media_type", "The request body must be application/json.")},
	{errMalformedRequest, newProblem(http.StatusBadRequest, "Bad Request", "malformed_request", "The request body must be a JSON object with exactly the fields of this endpoint.")},
	{calculator.ErrInvalidOperand, newProblem(http.StatusBadRequest, "Bad Request", "invalid_operand", "Numbers must be strings with at most 20 integer and 20 decimal digits.")},
	{calculator.ErrInvalidExponent, unprocessable("invalid_exponent", "The exponent must be a whole number from -1000 to 1000.")},
	{calculator.ErrDivisionByZero, unprocessable("division_by_zero", "Cannot divide by zero.")},
	{calculator.ErrNegativeSquareRoot, unprocessable("negative_square_root", "Cannot take the square root of a negative number.")},
	{calculator.ErrResultOutOfRange, unprocessable("result_out_of_range", "The result has more than 20 integer digits.")},
}

func newProblem(status int, title, code, detail string) problem {
	return problem{Type: "about:blank", Title: title, Status: status, Code: code, Detail: detail}
}

func unprocessable(code, detail string) problem {
	return newProblem(http.StatusUnprocessableEntity, "Unprocessable Content", code, detail)
}

func problemFor(err error) problem {
	var tooLarge payloadTooLargeError
	if errors.As(err, &tooLarge) {
		detail := fmt.Sprintf("The request body must not exceed %d bytes.", tooLarge.limit)
		return newProblem(http.StatusRequestEntityTooLarge, "Content Too Large", "payload_too_large", detail)
	}
	for _, known := range problems {
		if errors.Is(err, known.err) {
			return known.problem
		}
	}
	return internalError
}
