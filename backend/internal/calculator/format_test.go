package calculator_test

import (
	"testing"

	"github.com/RicottaM/tally-calculator/backend/internal/calculator"
)

func TestResultsNeverUseExponentNotation(t *testing.T) {
	runSuccesses(t, []success{
		{"add keeps a tiny value in full", binary(calculator.Add, smallestOperand, "0"), smallestOperand},
		{"subtract keeps a tiny negative value in full", binary(calculator.Subtract, "0", smallestOperand), "-" + smallestOperand},
		{"multiply writes a large round number in full", binary(calculator.Multiply, "10000000000", "1000000000"), "10000000000000000000"},
		{"multiply writes a tiny value in full", binary(calculator.Multiply, "0.00001", "0.00001"), "0.0000000001"},
		{"divide writes a large round number in full", binary(calculator.Divide, "1", "0.0000000000000000001"), "10000000000000000000"},
		{"divide writes a tiny value in full", binary(calculator.Divide, "1", "10000000000000000000"), "0.0000000000000000001"},
		{"power writes a large round number in full", binary(calculator.Power, "10", "19"), "10000000000000000000"},
		{"power writes a tiny value in full", binary(calculator.Power, "10", "-19"), "0.0000000000000000001"},
		{"sqrt writes a tiny value in full", unary(calculator.Sqrt, smallestOperand), "0.0000000001"},
		{"sqrt writes a large round number in full", unary(calculator.Sqrt, "10000000000000000"), "100000000"},
		{"percent writes a tiny value in full", unary(calculator.Percent, "0.000000000000000001"), smallestOperand},
		{"percent writes a large round number in full", unary(calculator.Percent, "10000000000000000000"), "100000000000000000"},
	})
}

func TestResultsHaveNoTrailingZeros(t *testing.T) {
	runSuccesses(t, []success{
		{"add drops the whole fraction", binary(calculator.Add, "1.50", "1.50"), "3"},
		{"add drops part of the fraction", binary(calculator.Add, "0.25", "0.25"), "0.5"},
		{"add of an operand written with zeros", binary(calculator.Add, "1.50000000000000000000", "0"), "1.5"},
		{"subtract drops the whole fraction", binary(calculator.Subtract, "2.75", "0.75"), "2"},
		{"multiply drops the whole fraction", binary(calculator.Multiply, "2.5", "4"), "10"},
		{"multiply drops part of the fraction", binary(calculator.Multiply, "0.5", "0.2"), "0.1"},
		{"divide drops the padded places", binary(calculator.Divide, "10", "4"), "2.5"},
		{"divide keeps integer zeros", binary(calculator.Divide, "1000", "10"), "100"},
		{"power drops the whole fraction", binary(calculator.Power, "0.5", "-1"), "2"},
		{"power drops part of the fraction", binary(calculator.Power, "0.50", "2"), "0.25"},
		{"sqrt drops the padded places", unary(calculator.Sqrt, "6.2500"), "2.5"},
		{"sqrt keeps integer zeros", unary(calculator.Sqrt, "10000"), "100"},
		{"percent drops the whole fraction", unary(calculator.Percent, "100"), "1"},
		{"percent keeps integer zeros", unary(calculator.Percent, "1000"), "10"},
	})
}

func TestResultsHaveNoLeadingZeros(t *testing.T) {
	runSuccesses(t, []success{
		{"add strips operand zeros", binary(calculator.Add, "007", "0"), "7"},
		{"add strips twenty-digit padding", binary(calculator.Add, "00000000000000000001", "0"), "1"},
		{"add keeps the single zero before the point", binary(calculator.Add, "000.5", "0"), "0.5"},
		{"subtract keeps the single zero before the point", binary(calculator.Subtract, "0", "0.5"), "-0.5"},
		{"multiply strips operand zeros", binary(calculator.Multiply, "0012", "003"), "36"},
		{"divide strips operand zeros", binary(calculator.Divide, "0100", "0010"), "10"},
		{"power strips operand zeros", binary(calculator.Power, "002", "010"), "1024"},
		{"sqrt strips operand zeros", unary(calculator.Sqrt, "0016"), "4"},
		{"percent strips operand zeros", unary(calculator.Percent, "0050"), "0.5"},
	})
}

func TestResultsAreNeverNegativeZero(t *testing.T) {
	runSuccesses(t, []success{
		{"add of negative zero and zero", binary(calculator.Add, "-0", "0"), "0"},
		{"add of two negative zeros", binary(calculator.Add, "-0", "-0.0"), "0"},
		{"add of opposites", binary(calculator.Add, "-1.5", "1.5"), "0"},
		{"subtract of equal negatives", binary(calculator.Subtract, "-1.5", "-1.5"), "0"},
		{"subtract zero from negative zero", binary(calculator.Subtract, "-0", "0"), "0"},
		{"multiply a negative by zero", binary(calculator.Multiply, "-5", "0"), "0"},
		{"multiply by negative zero", binary(calculator.Multiply, "5", "-0.00"), "0"},
		{"multiply rounds a negative to zero", binary(calculator.Multiply, "-"+smallestOperand, "0.4"), "0"},
		{"divide zero by a negative", binary(calculator.Divide, "0", "-5"), "0"},
		{"divide negative zero", binary(calculator.Divide, "-0", "5"), "0"},
		{"divide rounds a negative to zero", binary(calculator.Divide, "-"+smallestOperand, "4"), "0"},
		{"power of negative zero", binary(calculator.Power, "-0", "3"), "0"},
		{"power rounds a negative to zero", binary(calculator.Power, "-0.1", "21"), "0"},
		{"negative power rounds a negative to zero", binary(calculator.Power, "-10", "-21"), "0"},
		{"sqrt of negative zero", unary(calculator.Sqrt, "-0"), "0"},
		{"sqrt of negative zero with decimals", unary(calculator.Sqrt, "-0.000"), "0"},
		{"percent of negative zero", unary(calculator.Percent, "-0"), "0"},
		{"percent rounds a negative to zero", unary(calculator.Percent, "-0.0000000000000000004"), "0"},
	})
}

func TestEveryResultIsAValidOperand(t *testing.T) {
	results := []success{
		{"sum", binary(calculator.Add, "0.1", "0.2"), "0.3"},
		{"quotient", binary(calculator.Divide, "-2", "3"), "-0.66666666666666666667"},
		{"root", unary(calculator.Sqrt, "2"), "1.4142135623730950488"},
		{"largest product", binary(calculator.Multiply, maxOperand, "1"), maxOperand},
	}
	for _, tc := range results {
		t.Run(tc.name, func(t *testing.T) {
			first, err := tc.call()
			assertResult(t, first, err, tc.want)
			again, err := calculator.Add(first, "0")
			assertResult(t, again, err, tc.want)
		})
	}
}
