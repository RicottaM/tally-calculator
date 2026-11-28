package calculator

import (
	"regexp"
	"strings"

	"github.com/shopspring/decimal"
)

const (
	decimalPlaces    = 20
	integerDigits    = 20
	maxOperandLength = 42
)

var (
	operandForm = regexp.MustCompile(`^-?\d{1,20}(\.\d{1,20})?$`)
	rangeLimit  = decimal.New(1, integerDigits)
)

func parse(operand string) (decimal.Decimal, error) {
	if len(operand) > maxOperandLength || !operandForm.MatchString(operand) {
		return decimal.Decimal{}, ErrInvalidOperand
	}
	number, err := decimal.NewFromString(operand)
	if err != nil {
		return decimal.Decimal{}, ErrInvalidOperand
	}
	return number, nil
}

func format(result decimal.Decimal) (string, error) {
	rounded := result.Round(decimalPlaces)
	if rounded.Abs().GreaterThanOrEqual(rangeLimit) {
		return "", ErrResultOutOfRange
	}
	if rounded.IsZero() {
		return "0", nil
	}
	text := rounded.StringFixed(decimalPlaces)
	text = strings.TrimRight(text, "0")
	return strings.TrimSuffix(text, "."), nil
}
