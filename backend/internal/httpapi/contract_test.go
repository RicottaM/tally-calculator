package httpapi

import (
	"os"
	"regexp"
	"strconv"
	"strings"
	"testing"
)

func TestEveryProblemIsAnExampleInTheContract(t *testing.T) {
	contract, err := os.ReadFile("../../../api/openapi.yaml")
	if err != nil {
		t.Fatalf("reading the contract: %v", err)
	}
	documented := append([]problem{internalError, problemFor(payloadTooLargeError{limit: defaultMaxBodyBytes})}, knownProblems()...)
	for _, want := range documented {
		t.Run(want.Code, func(t *testing.T) {
			if !exampleOf(want).Match(contract) {
				t.Errorf("the contract has no example with exactly this type, title, status, code and detail: %+v", want)
			}
		})
	}
}

func exampleOf(want problem) *regexp.Regexp {
	lines := []string{
		"type: " + want.Type,
		"title: " + want.Title,
		"status: " + strconv.Itoa(want.Status),
		"code: " + want.Code,
		"detail: " + want.Detail,
	}
	for i, line := range lines {
		lines[i] = regexp.QuoteMeta(line)
	}
	return regexp.MustCompile(strings.Join(lines, `\n\s*`) + `\n`)
}

func knownProblems() []problem {
	known := make([]problem, 0, len(problems))
	for _, entry := range problems {
		known = append(known, entry.problem)
	}
	return known
}
