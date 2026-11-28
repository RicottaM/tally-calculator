package calculator_test

import (
	"testing"

	"github.com/RicottaM/tally-calculator/backend/internal/calculator"
)

func TestPower(t *testing.T) {
	runBinary(t, calculator.Power, []binaryCase{
		{"contract example 2 to the 10", "2", "10", "1024"},
		{"exponent one", "12.5", "1", "12.5"},
		{"exponent zero", "12.5", "0", "1"},
		{"zero to the zero is one", "0", "0", "1"},
		{"zero to a positive exponent", "0", "5", "0"},
		{"one to the largest exponent", "1", "1000", "1"},
		{"one to the smallest exponent", "1", "-1000", "1"},
		{"minus one to an even exponent", "-1", "1000", "1"},
		{"minus one to an odd exponent", "-1", "999", "-1"},
		{"minus one to a negative odd exponent", "-1", "-999", "-1"},
		{"negative base, odd exponent", "-2", "3", "-8"},
		{"negative base, even exponent", "-2", "2", "4"},
		{"fractional base", "1.5", "2", "2.25"},
		{"negative fractional base", "-1.5", "3", "-3.375"},
		{"largest power of ten in range", "10", "19", "10000000000000000000"},
		{"largest power of two in range", "2", "66", "73786976294838206464"},
		{"exact with exactly twenty decimal places", "0.5", "20", "0.00000095367431640625"},
		{"smallest positive result", "0.1", "20", smallestOperand},
	})
}

func TestPowerExponentIsJudgedByValue(t *testing.T) {
	runBinary(t, calculator.Power, []binaryCase{
		{"2.0 is a whole number", "2", "2.0", "4"},
		{"twenty decimal zeros", "2", "3.00000000000000000000", "8"},
		{"leading zeros", "2", "007", "128"},
		{"negative zero is zero", "5", "-0", "1"},
		{"negative whole number with decimal zeros", "2", "-1.0", "0.5"},
		{"upper bound 1000", "1", "1000.0", "1"},
		{"lower bound -1000", "-1", "-1000.00", "1"},
	})
}

func TestPowerRoundsOnceHalfAwayFromZero(t *testing.T) {
	runBinary(t, calculator.Power, []binaryCase{
		{"twenty-one exact places, half rounds up", "0.5", "21", "0.00000047683715820313"},
		{"negative base, half rounds away from zero", "-0.5", "21", "-0.00000047683715820313"},
		{"below half rounds to zero", "0.1", "21", "0"},
		{"long exact value rounded once", "1.1", "100", "13780.61233982227018411834"},
		{"shrinking base rounded once", "0.9", "100", "0.00002656139888758748"},
		{"largest exponent, shrinking base", "0.99", "1000", "0.00004317124741065825"},
		{"largest exponent, growing base", "1.01", "1000", "20959.15563781366006444125"},
		{"twenty thousand exact places", "1.00000000000000000001", "1000", "1.00000000000000001"},
		{"largest result of a fractional base", "1.5", "113", "79124735870541621451.77528994231061743778"},
	})
}

func TestPowerWithNegativeExponentRoundsTheExactQuotientOnce(t *testing.T) {
	runBinary(t, calculator.Power, []binaryCase{
		{"reciprocal", "2", "-1", "0.5"},
		{"exact quotient", "2", "-3", "0.125"},
		{"fractional base inverts exactly", "0.5", "-1", "2"},
		{"large exact inverse", "0.5", "-66", "73786976294838206464"},
		{"one third rounds down", "3", "-1", "0.33333333333333333333"},
		{"one ninth rounds down", "3", "-2", "0.11111111111111111111"},
		{"one sixth rounds up", "6", "-1", "0.16666666666666666667"},
		{"negative third rounds toward zero", "-3", "-1", "-0.33333333333333333333"},
		{"negative quotient rounds away from zero", "-3", "-3", "-0.03703703703703703704"},
		{"exact half rounds up", "2", "-21", "0.00000047683715820313"},
		{"smallest positive result", "10", "-20", smallestOperand},
		{"below half rounds to zero", "10", "-21", "0"},
		{"tiny quotient", "3", "-40", "0.00000000000000000008"},
		{"quotient of a large power", "7", "-10", "0.00000000354013317464"},
		{"growing quotient is not built from a rounded reciprocal", "0.3", "-30", "4856935749618861.13790624266497457519"},
		{"negative growing quotient", "-0.3", "-31", "-16189785832062870.45968747554991525065"},
		{"growing quotient near the range limit", "0.3", "-38", "74027370059729631731.53852560546525216342"},
		{"long growing quotient", "0.7", "-100", "3091690408090220.48482035814385311823"},
		{"smallest exponent, base just below one", "0.999", "-1000", "2.7196422164428503654"},
		{"smallest exponent, base one step below one", "0.99999999999999999999", "-1000", "1.00000000000000001"},
		{"smallest exponent, growing base rounds to zero", "1.05", "-1000", "0"},
	})
}

func TestPowerRejectsInvalidExponents(t *testing.T) {
	runFailures(t, []failure{
		{"fraction 2.5", binary(calculator.Power, "2", "2.5"), calculator.ErrInvalidExponent},
		{"fraction 0.5", binary(calculator.Power, "4", "0.5"), calculator.ErrInvalidExponent},
		{"negative fraction", binary(calculator.Power, "4", "-0.5"), calculator.ErrInvalidExponent},
		{"smallest fraction above a whole number", binary(calculator.Power, "2", "1.00000000000000000001"), calculator.ErrInvalidExponent},
		{"just above the upper bound", binary(calculator.Power, "1", "1001"), calculator.ErrInvalidExponent},
		{"fraction above the upper bound", binary(calculator.Power, "1", "1000.00000000000000000001"), calculator.ErrInvalidExponent},
		{"just below the lower bound", binary(calculator.Power, "1", "-1001"), calculator.ErrInvalidExponent},
		{"largest operand as exponent", binary(calculator.Power, "1", maxOperand), calculator.ErrInvalidExponent},
		{"largest negative integer as exponent", binary(calculator.Power, "1", "-"+maxInteger), calculator.ErrInvalidExponent},
		{"zero base does not hide it", binary(calculator.Power, "0", "2.5"), calculator.ErrInvalidExponent},
	})
}
