package calculator_test

import (
	"testing"

	"github.com/RicottaM/tally-calculator/backend/internal/calculator"
)

func TestSqrtOfPerfectSquaresIsExact(t *testing.T) {
	runUnary(t, calculator.Sqrt, []unaryCase{
		{"zero", "0", "0"},
		{"negative zero is zero", "-0", "0"},
		{"one", "1", "1"},
		{"four", "4", "2"},
		{"a quarter", "0.25", "0.5"},
		{"two decimal places", "1.44", "1.2"},
		{"four decimal places", "0.0001", "0.01"},
		{"trailing zeros in the operand", "6.2500", "2.5"},
		{"large perfect square", "15241578750190521", "123456789"},
		{"smallest operand", smallestOperand, "0.0000000001"},
	})
}

func TestSqrtIsTheNearestTwentyPlaceNumber(t *testing.T) {
	runUnary(t, calculator.Sqrt, []unaryCase{
		{"contract example sqrt(2) rounds down", "2", "1.4142135623730950488"},
		{"sqrt(3) rounds up", "3", "1.73205080756887729353"},
		{"sqrt(5) rounds up", "5", "2.23606797749978969641"},
		{"sqrt(7) drops a trailing zero", "7", "2.6457513110645905905"},
		{"sqrt(10) carries into a trailing zero", "10", "3.162277660168379332"},
		{"sqrt(0.5) rounds down", "0.5", "0.7071067811865475244"},
		{"nine-digit operand", "123456789", "11111.11106055555544054167"},
		{"tiny operand rounds up", "0.00000000000000000002", "0.00000000014142135624"},
		{"tiny operand rounds down", "0.00000000000000000003", "0.00000000017320508076"},
		{"twenty integer digits, a run of nines rounds up", maxInteger, "9999999999.99999999995"},
		{"largest operand rounds up to a whole number", maxOperand, "10000000000"},
	})
}

func TestSqrtRejectsNegativeNumbers(t *testing.T) {
	runFailures(t, []failure{
		{"minus one", unary(calculator.Sqrt, "-1"), calculator.ErrNegativeSquareRoot},
		{"negative perfect square", unary(calculator.Sqrt, "-4"), calculator.ErrNegativeSquareRoot},
		{"smallest negative magnitude", unary(calculator.Sqrt, "-"+smallestOperand), calculator.ErrNegativeSquareRoot},
		{"largest negative magnitude", unary(calculator.Sqrt, "-"+maxOperand), calculator.ErrNegativeSquareRoot},
		{"negative with leading zeros", unary(calculator.Sqrt, "-007.50"), calculator.ErrNegativeSquareRoot},
	})
}
