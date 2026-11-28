package calculator_test

import (
	"testing"

	"github.com/RicottaM/tally-calculator/backend/internal/calculator"
)

func TestAddIsExact(t *testing.T) {
	runBinary(t, calculator.Add, []binaryCase{
		{"contract example 0.1 + 0.2", "0.1", "0.2", "0.3"},
		{"integers", "2", "3", "5"},
		{"zero and zero", "0", "0", "0"},
		{"negative and positive", "-5", "3", "-2"},
		{"two negatives", "-1.5", "-2.5", "-4"},
		{"opposites cancel", "7.25", "-7.25", "0"},
		{"carries across the point", "0.9", "0.1", "1"},
		{"different scales", "1.005", "2.1", "3.105"},
		{"smallest step is kept", "1", smallestOperand, "1.00000000000000000001"},
		{"twenty decimal places on both sides", "0.11111111111111111111", "0.22222222222222222222", "0.33333333333333333333"},
		{"largest and smallest magnitude together", maxInteger, smallestOperand, "99999999999999999999.00000000000000000001"},
		{"largest operand plus zero", maxOperand, "0", maxOperand},
		{"largest operand plus its negation", maxOperand, "-" + maxOperand, "0"},
		{"leading zeros carry no meaning", "007", "003", "10"},
		{"trailing zeros carry no meaning", "1.50", "1.25", "2.75"},
	})
}

func TestSubtractIsExact(t *testing.T) {
	runBinary(t, calculator.Subtract, []binaryCase{
		{"contract example 1240 - 310", "1240", "310", "930"},
		{"result below zero", "3", "5", "-2"},
		{"equal operands", "4.2", "4.2", "0"},
		{"subtracting a negative", "5", "-3", "8"},
		{"negative minus positive", "-5", "3", "-8"},
		{"decimals that floats get wrong", "0.3", "0.1", "0.2"},
		{"borrow across the point", "1", "0.1", "0.9"},
		{"smallest step is kept", "1", smallestOperand, "0.99999999999999999999"},
		{"zero minus the largest operand", "0", maxOperand, "-" + maxOperand},
		{"largest operand minus itself", maxOperand, maxOperand, "0"},
		{"twenty integer digits", maxInteger, "1", "99999999999999999998"},
	})
}

func TestMultiply(t *testing.T) {
	runBinary(t, calculator.Multiply, []binaryCase{
		{"contract example 19.99 x 3", "19.99", "3", "59.97"},
		{"integers", "6", "7", "42"},
		{"by zero", "12345.678", "0", "0"},
		{"by one", "12345.678", "1", "12345.678"},
		{"decimals that floats get wrong", "0.1", "0.1", "0.01"},
		{"negative by positive", "-2.5", "4", "-10"},
		{"two negatives", "-1.5", "-1.5", "2.25"},
		{"small negative factor", "12345.6789", "-0.0001", "-1.23456789"},
		{"exact with twenty integer digits", "9999999999", "9999999999", "99999999980000000001"},
		{"exact product just below the range limit", "9999999999.5", "10000000000", "99999999995000000000"},
		{"exact with exactly twenty decimal places", "0.0000000001", "0.0000000001", smallestOperand},
		{"exact product of a long fraction", "0.33333333333333333333", "3", "0.99999999999999999999"},
		{"twenty-first place below half rounds down", "0.12345678901234567891", "0.1", "0.01234567890123456789"},
		{"exact half rounds away from zero", smallestOperand, "0.5", smallestOperand},
		{"negative exact half rounds away from zero", "-" + smallestOperand, "0.5", "-" + smallestOperand},
		{"below half rounds to zero", smallestOperand, "0.4", "0"},
		{"forty decimal places round to zero", smallestOperand, smallestOperand, "0"},
		{"forty decimal places rounded once", "1.00000000000000000001", "1.00000000000000000001", "1.00000000000000000002"},
		{"long fractions rounded once", "3.33333333333333333333", "3.33333333333333333333", "11.11111111111111111109"},
		{"largest operand times a long fraction", maxOperand, "0.99999999999999999999", "99999999999999999998.99999999999999999999"},
	})
}
