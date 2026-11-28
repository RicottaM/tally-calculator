package httpapi

import (
	"os"
	"strconv"
	"strings"
	"testing"
)

func TestEveryProblemMatchesAnExampleInTheContract(t *testing.T) {
	contract, err := os.ReadFile("../../../api/openapi.yaml")
	if err != nil {
		t.Fatalf("reading the contract: %v", err)
	}
	documented := append([]problem{internalError, problemFor(payloadTooLargeError{limit: defaultMaxBodyBytes})}, knownProblems()...)
	for _, want := range documented {
		t.Run(want.Code, func(t *testing.T) {
			for _, line := range []string{
				"title: " + want.Title,
				"status: " + strconv.Itoa(want.Status),
				"code: " + want.Code,
				"detail: " + want.Detail,
			} {
				if !strings.Contains(string(contract), line) {
					t.Errorf("the contract has no example line %q", line)
				}
			}
		})
	}
}

func knownProblems() []problem {
	known := make([]problem, 0, len(problems))
	for _, entry := range problems {
		known = append(known, entry.problem)
	}
	return known
}
