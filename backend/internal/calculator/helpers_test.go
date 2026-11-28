package calculator_test

import (
	"errors"
	"regexp"
	"testing"

	"github.com/RicottaM/tally-calculator/backend/internal/calculator"
)

const (
	maxOperand      = "99999999999999999999.99999999999999999999"
	maxInteger      = "99999999999999999999"
	smallestOperand = "0.00000000000000000001"
)

var canonicalDecimal = regexp.MustCompile(`\A-?(0|[1-9][0-9]{0,19})(\.[0-9]{0,19}[1-9])?\z`)

var sentinels = map[string]error{
	"invalid_operand":      calculator.ErrInvalidOperand,
	"invalid_exponent":     calculator.ErrInvalidExponent,
	"division_by_zero":     calculator.ErrDivisionByZero,
	"negative_square_root": calculator.ErrNegativeSquareRoot,
	"result_out_of_range":  calculator.ErrResultOutOfRange,
}

type binaryOperation func(a, b string) (string, error)

type unaryOperation func(value string) (string, error)

var binaryOperations = map[string]binaryOperation{
	"add":      calculator.Add,
	"subtract": calculator.Subtract,
	"multiply": calculator.Multiply,
	"divide":   calculator.Divide,
	"power":    calculator.Power,
}

var unaryOperations = map[string]unaryOperation{
	"sqrt":    calculator.Sqrt,
	"percent": calculator.Percent,
}

type call func() (string, error)

func binary(operation binaryOperation, a, b string) call {
	return func() (string, error) { return operation(a, b) }
}

func unary(operation unaryOperation, value string) call {
	return func() (string, error) { return operation(value) }
}

type binaryCase struct {
	name, a, b, want string
}

type unaryCase struct {
	name, value, want string
}

type success struct {
	name string
	call call
	want string
}

type failure struct {
	name    string
	call    call
	wantErr error
}

func runBinary(t *testing.T, operation binaryOperation, cases []binaryCase) {
	t.Helper()
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, err := operation(tc.a, tc.b)
			assertResult(t, got, err, tc.want)
		})
	}
}

func runUnary(t *testing.T, operation unaryOperation, cases []unaryCase) {
	t.Helper()
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, err := operation(tc.value)
			assertResult(t, got, err, tc.want)
		})
	}
}

func runSuccesses(t *testing.T, cases []success) {
	t.Helper()
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, err := tc.call()
			assertResult(t, got, err, tc.want)
		})
	}
}

func runFailures(t *testing.T, cases []failure) {
	t.Helper()
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, err := tc.call()
			assertFailure(t, got, err, tc.wantErr)
		})
	}
}

func assertResult(t *testing.T, got string, err error, want string) {
	t.Helper()
	if err != nil {
		t.Fatalf("got error %v, want result %q", err, want)
	}
	if got != want {
		t.Errorf("got %q, want %q", got, want)
	}
	if !isCanonical(got) {
		t.Errorf("result %q is not in the canonical form of the contract", got)
	}
}

func assertFailure(t *testing.T, got string, err, wantErr error) {
	t.Helper()
	if !errors.Is(err, wantErr) {
		t.Fatalf("got result %q and error %v, want error %v", got, err, wantErr)
	}
	if matched := matchedCodes(err); len(matched) != 1 {
		t.Errorf("error %v matches the codes %v, want exactly one", err, matched)
	}
}

func isCanonical(result string) bool {
	return canonicalDecimal.MatchString(result)
}

func matchedCodes(err error) []string {
	var matched []string
	for code, sentinel := range sentinels {
		if errors.Is(err, sentinel) {
			matched = append(matched, code)
		}
	}
	return matched
}
