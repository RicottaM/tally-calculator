package calculator_test

import (
	"go/parser"
	"go/token"
	"os"
	"strconv"
	"strings"
	"testing"
)

func TestPackageImportsNothingRelatedToHTTPOrJSON(t *testing.T) {
	sources := packageSourceFiles(t)
	if len(sources) == 0 {
		t.Fatal("the calculator package has no source files")
	}
	for _, source := range sources {
		for _, imported := range importsOf(t, source) {
			if isHTTPOrJSON(imported) {
				t.Errorf("%s imports %q, which the pure calculator package must not depend on", source, imported)
			}
		}
	}
}

func isHTTPOrJSON(importPath string) bool {
	return importPath == "net" ||
		strings.HasPrefix(importPath, "net/") ||
		strings.Contains(importPath, "http") ||
		strings.Contains(importPath, "json")
}

func packageSourceFiles(t *testing.T) []string {
	t.Helper()
	entries, err := os.ReadDir(".")
	if err != nil {
		t.Fatalf("listing the package directory: %v", err)
	}
	var sources []string
	for _, entry := range entries {
		name := entry.Name()
		if !entry.IsDir() && strings.HasSuffix(name, ".go") && !strings.HasSuffix(name, "_test.go") {
			sources = append(sources, name)
		}
	}
	return sources
}

func importsOf(t *testing.T, source string) []string {
	t.Helper()
	file, err := parser.ParseFile(token.NewFileSet(), source, nil, parser.ImportsOnly)
	if err != nil {
		t.Fatalf("parsing %s: %v", source, err)
	}
	var imports []string
	for _, spec := range file.Imports {
		path, err := strconv.Unquote(spec.Path.Value)
		if err != nil {
			t.Fatalf("reading an import path in %s: %v", source, err)
		}
		imports = append(imports, path)
	}
	return imports
}
