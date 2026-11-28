package calculator_test

import (
	"strings"
	"testing"

	"github.com/RicottaM/tally-calculator/backend/internal/calculator"
)

var invalidOperands = []struct {
	name, input string
}{
	{"empty string", ""},
	{"single space", " "},
	{"leading space", " 1"},
	{"trailing space", "1 "},
	{"space inside", "1 2"},
	{"leading tab", "\t1"},
	{"trailing newline", "1\n"},
	{"trailing carriage return", "1\r"},
	{"non-breaking space", "1 "},
	{"NaN", "NaN"},
	{"lowercase nan", "nan"},
	{"Infinity", "Infinity"},
	{"negative Infinity", "-Infinity"},
	{"Inf", "Inf"},
	{"signed inf", "+inf"},
	{"hexadecimal", "0x1F"},
	{"hexadecimal uppercase prefix", "0X1f"},
	{"hexadecimal float", "0x1p4"},
	{"binary literal", "0b101"},
	{"octal literal", "0o17"},
	{"comma thousands separator", "1,000"},
	{"underscore separator", "1_000"},
	{"space thousands separator", "1 000"},
	{"apostrophe separator", "1'000"},
	{"decimal comma", "1,5"},
	{"exponent notation", "1e3"},
	{"uppercase exponent", "1E3"},
	{"negative exponent", "1e-3"},
	{"exponent on a decimal", "1.5e2"},
	{"leading plus sign", "+5"},
	{"missing integer digits", ".5"},
	{"missing integer digits after a minus", "-.5"},
	{"missing decimal digits", "5."},
	{"lone minus", "-"},
	{"lone point", "."},
	{"double minus", "--1"},
	{"trailing minus", "1-"},
	{"two points", "1.2.3"},
	{"letters", "abc"},
	{"digit then letter", "1a"},
	{"fraction", "1/2"},
	{"parentheses", "(1)"},
	{"currency sign", "$1"},
	{"percent sign", "1%"},
	{"Unicode minus sign", "−1"},
	{"Arabic-Indic digit", "٣"},
	{"fullwidth digit", "１"},
	{"vulgar fraction", "½"},
	{"NUL byte", "\x00"},
	{"digit then NUL byte", "1\x00"},
	{"invalid UTF-8", "\xff"},
	{"twenty-one integer digits", "100000000000000000000"},
	{"twenty-one integer digits with leading zeros", "000000000000000000001"},
	{"negative with twenty-one integer digits", "-100000000000000000000"},
	{"twenty-one decimal digits", "0.000000000000000000001"},
	{"twenty-one decimal digits with trailing zeros", "1.500000000000000000000"},
	{"forty-three characters", "-" + maxOperand + "9"},
	{"one thousand digits", strings.Repeat("9", 1000)},
	{"one megabyte of digits", strings.Repeat("9", 1<<20)},
	{"one megabyte of decimal zeros", "1." + strings.Repeat("0", 1<<20)},
}

func TestEveryOperationRejectsOperandsOutsideTheContractFormat(t *testing.T) {
	for _, tc := range invalidOperands {
		t.Run(tc.name, func(t *testing.T) {
			assertEveryOperationRejects(t, tc.input)
		})
	}
}

func assertEveryOperationRejects(t *testing.T, input string) {
	t.Helper()
	for name, operation := range binaryOperations {
		got, err := operation(input, "1")
		assertRejected(t, name+" first operand", got, err)
		got, err = operation("1", input)
		assertRejected(t, name+" second operand", got, err)
		got, err = operation(input, input)
		assertRejected(t, name+" both operands", got, err)
	}
	for name, operation := range unaryOperations {
		got, err := operation(input)
		assertRejected(t, name, got, err)
	}
}

func assertRejected(t *testing.T, position, got string, err error) {
	t.Helper()
	if matched := matchedCodes(err); len(matched) != 1 || matched[0] != "invalid_operand" {
		t.Errorf("%s: got result %q and error %v, want %v", position, got, err, calculator.ErrInvalidOperand)
	}
}

func TestOperandsInTheContractFormatAreAccepted(t *testing.T) {
	runBinary(t, calculator.Add, []binaryCase{
		{"zero", "0", "0", "0"},
		{"negative zero", "-0", "0", "0"},
		{"negative zero with decimals", "-0.0", "0", "0"},
		{"single digit", "7", "0", "7"},
		{"negative decimal", "-0.5", "0", "-0.5"},
		{"leading zeros", "007", "0", "7"},
		{"trailing decimal zeros", "1.50", "0", "1.5"},
		{"twenty integer digits", maxInteger, "0", maxInteger},
		{"twenty zeros", "00000000000000000000", "0", "0"},
		{"twenty decimal digits", smallestOperand, "0", smallestOperand},
		{"twenty decimal zeros", "0.00000000000000000000", "0", "0"},
		{"longest positive operand", maxOperand, "0", maxOperand},
		{"longest negative operand, forty-two characters", "-" + maxOperand, "0", "-" + maxOperand},
		{"second operand with leading and trailing zeros", "0", "-00012.3400", "-12.34"},
	})
}

func TestEveryOperationAcceptsTheLongestOperandForm(t *testing.T) {
	const padded = "00000000000000000004.00000000000000000000"
	runSuccesses(t, []success{
		{"add", binary(calculator.Add, padded, padded), "8"},
		{"subtract", binary(calculator.Subtract, padded, "-"+padded), "8"},
		{"multiply", binary(calculator.Multiply, padded, padded), "16"},
		{"divide", binary(calculator.Divide, padded, "-"+padded), "-1"},
		{"power", binary(calculator.Power, padded, padded), "256"},
		{"sqrt", unary(calculator.Sqrt, padded), "2"},
		{"percent", unary(calculator.Percent, "-"+padded), "-0.04"},
	})
}
