package calculator

import "errors"

var (
	ErrInvalidOperand     = errors.New("invalid operand")
	ErrInvalidExponent    = errors.New("invalid exponent")
	ErrDivisionByZero     = errors.New("division by zero")
	ErrNegativeSquareRoot = errors.New("square root of a negative number")
	ErrResultOutOfRange   = errors.New("result out of range")
)
