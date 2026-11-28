package calculator_test

import (
	"regexp"
	"testing"

	"github.com/RicottaM/tally-calculator/backend/internal/calculator"
)

const maxSeedLength = 64

var contractOperand = regexp.MustCompile(`\A-?[0-9]{1,20}(\.[0-9]{1,20})?\z`)

var validFuzzSeeds = []string{
	"0", "-0", "7", "-0.5", "007", "1.50", "32.4975", "1024", "1000", "-1000", "2.0",
	maxInteger, smallestOperand, maxOperand, "-" + maxOperand,
}

func FuzzOperandParsing(f *testing.F) {
	for _, seed := range validFuzzSeeds {
		f.Add(seed)
	}
	for _, tc := range invalidOperands {
		if len(tc.input) <= maxSeedLength {
			f.Add(tc.input)
		}
	}

	f.Fuzz(func(t *testing.T, input string) {
		if !contractOperand.MatchString(input) {
			assertEveryOperationRejects(t, input)
			return
		}
		assertParsesToACanonicalValue(t, input)
		assertEveryOperationHandles(t, input)
	})
}

func assertParsesToACanonicalValue(t *testing.T, input string) {
	t.Helper()
	got, err := calculator.Add(input, "0")
	if err != nil {
		t.Fatalf("Add(%q, 0) failed with %v, want the operand accepted", input, err)
	}
	if !isCanonical(got) {
		t.Fatalf("Add(%q, 0) = %q, which is not in canonical form", input, got)
	}
	again, err := calculator.Add(got, "0")
	if err != nil || again != got {
		t.Fatalf("Add(%q, 0) = %q, %v, want the canonical value unchanged", got, again, err)
	}
}

func assertEveryOperationHandles(t *testing.T, input string) {
	t.Helper()
	for name, operation := range binaryOperations {
		got, err := operation(input, input)
		assertCanonicalResultOrKnownError(t, name, got, err)
	}
	for name, operation := range unaryOperations {
		got, err := operation(input)
		assertCanonicalResultOrKnownError(t, name, got, err)
	}
}

func assertCanonicalResultOrKnownError(t *testing.T, operation, got string, err error) {
	t.Helper()
	if err == nil {
		if !isCanonical(got) {
			t.Errorf("%s returned %q, which is not in canonical form", operation, got)
		}
		return
	}
	matched := matchedCodes(err)
	if len(matched) != 1 {
		t.Errorf("%s failed with %v, which matches the codes %v, want exactly one", operation, err, matched)
		return
	}
	if matched[0] == "invalid_operand" {
		t.Errorf("%s rejected the valid operand as invalid", operation)
	}
}
