package calculator_test

import (
	"errors"
	"testing"

	"github.com/RicottaM/tally-calculator/backend/internal/calculator"
)

func TestEachContractCodeHasItsOwnDistinctError(t *testing.T) {
	messages := map[string]string{}
	for code, sentinel := range sentinels {
		if sentinel == nil {
			t.Fatalf("the error for %s is nil", code)
		}
		if sentinel.Error() == "" {
			t.Errorf("the error for %s has an empty message", code)
		}
		if other, taken := messages[sentinel.Error()]; taken {
			t.Errorf("%s and %s share the message %q", code, other, sentinel.Error())
		}
		messages[sentinel.Error()] = code
		for otherCode, other := range sentinels {
			if code != otherCode && errors.Is(sentinel, other) {
				t.Errorf("the error for %s also matches %s", code, otherCode)
			}
		}
	}
}

func TestDivisionByZero(t *testing.T) {
	runFailures(t, []failure{
		{"divide by zero", binary(calculator.Divide, "1", "0"), calculator.ErrDivisionByZero},
		{"divide zero by zero", binary(calculator.Divide, "0", "0"), calculator.ErrDivisionByZero},
		{"divide a negative by zero", binary(calculator.Divide, "-5", "0"), calculator.ErrDivisionByZero},
		{"divide by zero written with decimals", binary(calculator.Divide, "1", "0.000"), calculator.ErrDivisionByZero},
		{"divide by zero written with twenty decimals", binary(calculator.Divide, "1", "0.00000000000000000000"), calculator.ErrDivisionByZero},
		{"divide by negative zero", binary(calculator.Divide, "1", "-0"), calculator.ErrDivisionByZero},
		{"divide by zero written with leading zeros", binary(calculator.Divide, "1", "000"), calculator.ErrDivisionByZero},
		{"zero to the minus one", binary(calculator.Power, "0", "-1"), calculator.ErrDivisionByZero},
		{"zero to the smallest exponent", binary(calculator.Power, "0", "-1000"), calculator.ErrDivisionByZero},
		{"zero with decimals to a negative exponent", binary(calculator.Power, "0.00", "-2.0"), calculator.ErrDivisionByZero},
		{"negative zero to a negative exponent", binary(calculator.Power, "-0", "-3"), calculator.ErrDivisionByZero},
	})
}

func TestResultOutOfRange(t *testing.T) {
	runFailures(t, []failure{
		{"add reaches twenty-one digits", binary(calculator.Add, maxInteger, "1"), calculator.ErrResultOutOfRange},
		{"add carries from the fraction", binary(calculator.Add, maxOperand, smallestOperand), calculator.ErrResultOutOfRange},
		{"add of two largest operands", binary(calculator.Add, maxOperand, maxOperand), calculator.ErrResultOutOfRange},
		{"add of two largest negative operands", binary(calculator.Add, "-"+maxOperand, "-"+maxOperand), calculator.ErrResultOutOfRange},
		{"subtract below the negative limit", binary(calculator.Subtract, "-"+maxInteger, "1"), calculator.ErrResultOutOfRange},
		{"subtract a negative above the limit", binary(calculator.Subtract, maxInteger, "-1"), calculator.ErrResultOutOfRange},
		{"multiply to exactly twenty-one digits", binary(calculator.Multiply, "10000000000", "10000000000"), calculator.ErrResultOutOfRange},
		{"multiply two largest operands", binary(calculator.Multiply, maxOperand, maxOperand), calculator.ErrResultOutOfRange},
		{"multiply to a large negative", binary(calculator.Multiply, "-"+maxOperand, maxOperand), calculator.ErrResultOutOfRange},
		{"multiply rounds up to twenty-one digits", binary(calculator.Multiply, "9999999999.99999999999999999999", "10000000000.00000000000000000001"), calculator.ErrResultOutOfRange},
		{"divide one by the smallest operand", binary(calculator.Divide, "1", smallestOperand), calculator.ErrResultOutOfRange},
		{"divide the largest by the smallest", binary(calculator.Divide, maxOperand, smallestOperand), calculator.ErrResultOutOfRange},
		{"divide to a large negative", binary(calculator.Divide, "-"+maxInteger, "0.1"), calculator.ErrResultOutOfRange},
		{"divide just past the limit", binary(calculator.Divide, maxOperand, "0.99999999999999999999"), calculator.ErrResultOutOfRange},
		{"ten to the twenty", binary(calculator.Power, "10", "20"), calculator.ErrResultOutOfRange},
		{"two to the sixty-seven", binary(calculator.Power, "2", "67"), calculator.ErrResultOutOfRange},
		{"two to the largest exponent", binary(calculator.Power, "2", "1000"), calculator.ErrResultOutOfRange},
		{"fractional base just past the limit", binary(calculator.Power, "1.5", "114"), calculator.ErrResultOutOfRange},
		{"negative base to an odd exponent", binary(calculator.Power, "-10", "21"), calculator.ErrResultOutOfRange},
		{"negative exponent of a small base", binary(calculator.Power, "0.1", "-20"), calculator.ErrResultOutOfRange},
		{"growing quotient just past the limit", binary(calculator.Power, "0.3", "-39"), calculator.ErrResultOutOfRange},
	})
}

func TestTheLargestResultsStayInRange(t *testing.T) {
	runSuccesses(t, []success{
		{"add up to the limit", binary(calculator.Add, "99999999999999999998.99999999999999999999", "1"), maxOperand},
		{"subtract down to the negative limit", binary(calculator.Subtract, "-99999999999999999998.99999999999999999999", "1"), "-" + maxOperand},
		{"multiply up to the limit", binary(calculator.Multiply, "33333333333333333333.33333333333333333333", "3"), maxOperand},
		{"divide up to twenty digits", binary(calculator.Divide, maxInteger, "1"), maxInteger},
		{"power with exponent one", binary(calculator.Power, "-"+maxOperand, "1"), "-" + maxOperand},
	})
}

func TestTheFirstApplicableErrorInContractOrderIsReturned(t *testing.T) {
	runFailures(t, []failure{
		{"invalid base before invalid exponent", binary(calculator.Power, "abc", "2.5"), calculator.ErrInvalidOperand},
		{"malformed exponent is an invalid operand", binary(calculator.Power, "2", "abc"), calculator.ErrInvalidOperand},
		{"exponent in exponent notation is an invalid operand", binary(calculator.Power, "2", "1e2"), calculator.ErrInvalidOperand},
		{"over-long exponent is an invalid operand", binary(calculator.Power, "2", "100000000000000000000"), calculator.ErrInvalidOperand},
		{"invalid base before division by zero", binary(calculator.Power, "0x0", "-1"), calculator.ErrInvalidOperand},
		{"invalid dividend before division by zero", binary(calculator.Divide, "abc", "0"), calculator.ErrInvalidOperand},
		{"invalid divisor before out of range", binary(calculator.Divide, maxOperand, "0e0"), calculator.ErrInvalidOperand},
		{"invalid operand before negative square root", unary(calculator.Sqrt, "-1e3"), calculator.ErrInvalidOperand},
		{"invalid exponent before division by zero", binary(calculator.Power, "0", "-2.5"), calculator.ErrInvalidExponent},
		{"exponent out of bounds before division by zero", binary(calculator.Power, "0", "-1001"), calculator.ErrInvalidExponent},
		{"invalid exponent before out of range", binary(calculator.Power, maxOperand, "1001"), calculator.ErrInvalidExponent},
		{"fractional exponent before out of range", binary(calculator.Power, maxOperand, "999.5"), calculator.ErrInvalidExponent},
		{"division by zero before out of range", binary(calculator.Divide, maxOperand, "0"), calculator.ErrDivisionByZero},
	})
}
