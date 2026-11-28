package calculator

import (
	"fmt"

	"github.com/shopspring/decimal"
)

var (
	one         = decimal.NewFromInt(1)
	maxExponent = decimal.NewFromInt(1000)
)

func power(base, exponent decimal.Decimal) (decimal.Decimal, error) {
	if !exponent.IsInteger() || exponent.Abs().GreaterThan(maxExponent) {
		return decimal.Decimal{}, ErrInvalidExponent
	}
	if exponent.IsZero() {
		return one, nil
	}
	if exponent.IsNegative() && base.IsZero() {
		return decimal.Decimal{}, ErrDivisionByZero
	}
	exact, err := base.PowBigInt(exponent.Abs().BigInt())
	if err != nil {
		return decimal.Decimal{}, fmt.Errorf("raising %s to the power %s: %w", base, exponent, err)
	}
	if exponent.IsNegative() {
		return one.DivRound(exact, decimalPlaces), nil
	}
	return exact, nil
}
