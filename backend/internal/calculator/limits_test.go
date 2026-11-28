package calculator_test

import (
	"runtime"
	"strings"
	"testing"
	"time"

	"github.com/RicottaM/tally-calculator/backend/internal/calculator"
)

const (
	callTimeLimit       = time.Second
	worstCaseAllocLimit = 64 << 20
)

var worstCaseSuccesses = []success{
	{"largest base to the smallest exponent", binary(calculator.Power, maxOperand, "-1000"), "0"},
	{"smallest base to the largest exponent", binary(calculator.Power, smallestOperand, "1000"), "0"},
	{"twenty thousand exact decimal places", binary(calculator.Power, "1.00000000000000000001", "1000"), "1.00000000000000001"},
	{"long quotient of a twenty thousand place power", binary(calculator.Power, "0.99999999999999999999", "-1000"), "1.00000000000000001"},
	{"largest exponent with a long result", binary(calculator.Power, "1.01", "1000"), "20959.15563781366006444125"},
	{"smallest exponent with a long result", binary(calculator.Power, "0.999", "-1000"), "2.7196422164428503654"},
	{"smallest operand over the largest", binary(calculator.Divide, smallestOperand, maxOperand), "0"},
	{"largest operand over a long divisor", binary(calculator.Divide, maxOperand, "3.33333333333333333333"), "30000000000000000000.03"},
	{"square root of the largest operand", unary(calculator.Sqrt, maxOperand), "10000000000"},
	{"square root of the smallest operand", unary(calculator.Sqrt, smallestOperand), "0.0000000001"},
	{"percent of the largest operand", unary(calculator.Percent, maxOperand), "1000000000000000000"},
}

var worstCaseFailures = []failure{
	{"largest base to the largest exponent", binary(calculator.Power, maxOperand, "1000"), calculator.ErrResultOutOfRange},
	{"largest negative base to an odd exponent", binary(calculator.Power, "-"+maxOperand, "999"), calculator.ErrResultOutOfRange},
	{"smallest base to the smallest exponent", binary(calculator.Power, smallestOperand, "-1000"), calculator.ErrResultOutOfRange},
	{"exponent far beyond the bound", binary(calculator.Power, "1.00000000000000000001", maxInteger), calculator.ErrInvalidExponent},
	{"negative exponent far beyond the bound", binary(calculator.Power, "0.99999999999999999999", "-"+maxInteger), calculator.ErrInvalidExponent},
	{"largest operand over the smallest", binary(calculator.Divide, maxOperand, smallestOperand), calculator.ErrResultOutOfRange},
	{"product of the largest operands", binary(calculator.Multiply, maxOperand, maxOperand), calculator.ErrResultOutOfRange},
}

func TestWorstCaseRequestsReturnQuickly(t *testing.T) {
	for _, tc := range worstCaseSuccesses {
		t.Run(tc.name, func(t *testing.T) {
			got, err := finishWithin(t, callTimeLimit, tc.call)
			assertResult(t, got, err, tc.want)
		})
	}
	for _, tc := range worstCaseFailures {
		t.Run(tc.name, func(t *testing.T) {
			got, err := finishWithin(t, callTimeLimit, tc.call)
			assertFailure(t, got, err, tc.wantErr)
		})
	}
}

func TestOversizedOperandsAreRejectedQuickly(t *testing.T) {
	oversized := map[string]string{
		"sixteen megabytes of digits":        strings.Repeat("9", 16<<20),
		"sixteen megabytes of decimal zeros": "0." + strings.Repeat("0", 16<<20),
		"sixteen megabytes of minus signs":   strings.Repeat("-", 16<<20),
		"sixteen megabytes of exponent":      "1e" + strings.Repeat("9", 16<<20),
	}
	for name, input := range oversized {
		t.Run(name, func(t *testing.T) {
			for operationName, operation := range binaryOperations {
				got, err := finishWithin(t, callTimeLimit, binary(operation, input, input))
				assertRejected(t, operationName, got, err)
			}
			for operationName, operation := range unaryOperations {
				got, err := finishWithin(t, callTimeLimit, unary(operation, input))
				assertRejected(t, operationName, got, err)
			}
		})
	}
}

func TestWorstCaseRequestsAllocateWithinABound(t *testing.T) {
	var before, after runtime.MemStats
	runtime.GC()
	runtime.ReadMemStats(&before)
	for _, tc := range worstCaseSuccesses {
		_, _ = tc.call()
	}
	for _, tc := range worstCaseFailures {
		_, _ = tc.call()
	}
	runtime.ReadMemStats(&after)

	if allocated := after.TotalAlloc - before.TotalAlloc; allocated > worstCaseAllocLimit {
		t.Errorf("worst-case calls allocated %d bytes, want at most %d", allocated, worstCaseAllocLimit)
	}
}

func finishWithin(t *testing.T, limit time.Duration, c call) (string, error) {
	t.Helper()
	type outcome struct {
		result string
		err    error
	}
	done := make(chan outcome, 1)
	go func() {
		result, err := c()
		done <- outcome{result, err}
	}()
	select {
	case finished := <-done:
		return finished.result, finished.err
	case <-time.After(limit):
		t.Fatalf("the call did not return within %s", limit)
		return "", nil
	}
}
