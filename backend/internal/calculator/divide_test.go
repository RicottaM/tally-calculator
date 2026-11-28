package calculator_test

import (
	"testing"

	"github.com/RicottaM/tally-calculator/backend/internal/calculator"
)

func TestDivide(t *testing.T) {
	runBinary(t, calculator.Divide, []binaryCase{
		{"contract example 129.99 / 4", "129.99", "4", "32.4975"},
		{"exact integer quotient", "10", "2", "5"},
		{"exact short quotient", "1", "8", "0.125"},
		{"zero dividend", "0", "5", "0"},
		{"by one", "12.5", "1", "12.5"},
		{"by itself", maxOperand, maxOperand, "1"},
		{"negative dividend", "-10", "4", "-2.5"},
		{"negative divisor", "10", "-4", "-2.5"},
		{"two negatives", "-10", "-4", "2.5"},
		{"divisor below one", "1", "0.5", "2"},
		{"largest quotient with twenty integer digits", "0.1", smallestOperand, "10000000000000000000"},
		{"long integer part and long fraction", maxInteger, "7", "14285714285714285714.14285714285714285714"},
		{"quotient just below the range limit", "29999999999999999999.99999999999999999999", "0.3", "99999999999999999999.99999999999999999997"},
	})
}

func TestDivideRoundsHalfAwayFromZeroAtTwentyPlaces(t *testing.T) {
	runBinary(t, calculator.Divide, []binaryCase{
		{"1 / 3 rounds down", "1", "3", "0.33333333333333333333"},
		{"2 / 3 rounds up", "2", "3", "0.66666666666666666667"},
		{"-1 / 3 rounds toward zero", "-1", "3", "-0.33333333333333333333"},
		{"-2 / 3 rounds away from zero", "-2", "3", "-0.66666666666666666667"},
		{"2 / -3 rounds away from zero", "2", "-3", "-0.66666666666666666667"},
		{"1 / 6 rounds up", "1", "6", "0.16666666666666666667"},
		{"5 / 9 rounds up", "5", "9", "0.55555555555555555556"},
		{"1 / 7 rounds down", "1", "7", "0.14285714285714285714"},
		{"22 / 7 rounds down", "22", "7", "3.14285714285714285714"},
		{"-7 / 3 keeps its integer part", "-7", "3", "-2.33333333333333333333"},
		{"100 / 3 keeps twenty places", "100", "3", "33.33333333333333333333"},
		{"exact half rounds up", smallestOperand, "2", smallestOperand},
		{"negative exact half rounds away from zero", "-" + smallestOperand, "2", "-" + smallestOperand},
		{"exact half above an odd digit rounds up", "0.00000000000000000003", "2", "0.00000000000000000002"},
		{"exact half above an even digit rounds up", "0.00000000000000000005", "2", "0.00000000000000000003"},
		{"seven halves round up", "0.00000000000000000007", "2", "0.00000000000000000004"},
		{"a quarter of the smallest step rounds to zero", smallestOperand, "4", "0"},
		{"a third of the smallest step rounds to zero", smallestOperand, "3", "0"},
		{"reciprocal of the largest operand", "1", maxOperand, smallestOperand},
		{"smallest over largest rounds to zero", smallestOperand, maxOperand, "0"},
		{"reciprocal of a tiny divisor", "1", "0.00000000000000000003", "33333333333333333333.33333333333333333333"},
	})
}

func TestPercentIsValueDividedByOneHundred(t *testing.T) {
	runUnary(t, calculator.Percent, []unaryCase{
		{"contract example 20 percent", "20", "0.2"},
		{"fifty", "50", "0.5"},
		{"one hundred", "100", "1"},
		{"one thousand", "1000", "10"},
		{"zero", "0", "0"},
		{"negative", "-5", "-0.05"},
		{"fraction", "12.5", "0.125"},
		{"one", "1", "0.01"},
		{"twenty integer digits", maxInteger, "999999999999999999.99"},
		{"eighteen decimal places stay exact", "0.000000000000000001", smallestOperand},
	})
}

func TestPercentRoundsHalfAwayFromZeroAtTwentyPlaces(t *testing.T) {
	runUnary(t, calculator.Percent, []unaryCase{
		{"exact half rounds up", "0.0000000000000000005", smallestOperand},
		{"negative exact half rounds away from zero", "-0.0000000000000000005", "-" + smallestOperand},
		{"just below half rounds to zero", "0.00000000000000000049", "0"},
		{"half above an odd digit rounds up", "0.0000000000000000015", "0.00000000000000000002"},
		{"half above an even digit rounds up", "0.0000000000000000025", "0.00000000000000000003"},
		{"smallest operand rounds to zero", smallestOperand, "0"},
		{"largest operand rounds up into the integer part", maxOperand, "1000000000000000000"},
		{"twenty-second place is dropped", "1.23456789012345678912", "0.01234567890123456789"},
		{"twenty-first place of five rounds up", "1.2345678901234567895", "0.0123456789012345679"},
	})
}
