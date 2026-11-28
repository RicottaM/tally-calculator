package calculator

import "github.com/shopspring/decimal"

var hundred = decimal.NewFromInt(100)

func Add(a, b string) (string, error) {
	return binary(a, b, func(x, y decimal.Decimal) (decimal.Decimal, error) {
		return x.Add(y), nil
	})
}

func Subtract(a, b string) (string, error) {
	return binary(a, b, func(x, y decimal.Decimal) (decimal.Decimal, error) {
		return x.Sub(y), nil
	})
}

func Multiply(a, b string) (string, error) {
	return binary(a, b, func(x, y decimal.Decimal) (decimal.Decimal, error) {
		return x.Mul(y), nil
	})
}

func Divide(a, b string) (string, error) {
	return binary(a, b, func(x, y decimal.Decimal) (decimal.Decimal, error) {
		if y.IsZero() {
			return decimal.Decimal{}, ErrDivisionByZero
		}
		return x.DivRound(y, decimalPlaces), nil
	})
}

func Power(base, exponent string) (string, error) {
	return binary(base, exponent, power)
}

func Sqrt(value string) (string, error) {
	return unary(value, func(x decimal.Decimal) (decimal.Decimal, error) {
		if x.IsNegative() {
			return decimal.Decimal{}, ErrNegativeSquareRoot
		}
		return x.SqrtRound(decimalPlaces)
	})
}

func Percent(value string) (string, error) {
	return unary(value, func(x decimal.Decimal) (decimal.Decimal, error) {
		return x.DivRound(hundred, decimalPlaces), nil
	})
}

func binary(a, b string, operation func(x, y decimal.Decimal) (decimal.Decimal, error)) (string, error) {
	x, err := parse(a)
	if err != nil {
		return "", err
	}
	y, err := parse(b)
	if err != nil {
		return "", err
	}
	result, err := operation(x, y)
	if err != nil {
		return "", err
	}
	return toResult(result)
}

func unary(value string, operation func(x decimal.Decimal) (decimal.Decimal, error)) (string, error) {
	x, err := parse(value)
	if err != nil {
		return "", err
	}
	result, err := operation(x)
	if err != nil {
		return "", err
	}
	return toResult(result)
}
