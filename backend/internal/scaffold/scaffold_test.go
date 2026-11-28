// Package scaffold holds repository-level checks for the project skeleton:
// layout, pinned versions, Makefile targets, CI and ignore rules. It contains
// tests only.
package scaffold

import (
	"encoding/json"
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
)

// The tests run in backend/internal/scaffold.
const repoRoot = "../../.."

var exactVersion = regexp.MustCompile(`^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$`)

func TestLayoutSeparatesGoModuleAndViteReactTypeScriptProject(t *testing.T) {
	for _, path := range []string{
		"backend/go.mod",
		"backend/cmd/server/main.go",
		"frontend/package.json",
		"frontend/index.html",
		"frontend/vite.config.ts",
		"frontend/src/App.tsx",
	} {
		if _, err := os.Stat(filepath.Join(repoRoot, path)); err != nil {
			t.Errorf("%s is missing: %v", path, err)
		}
	}

	versions := npmVersions(t)
	for _, name := range []string{"react", "react-dom", "vite", "typescript", "vitest"} {
		if _, ok := versions[name]; !ok {
			t.Errorf("frontend/package.json does not depend on %s", name)
		}
	}
}

func TestTypeScriptStrictModeIsOn(t *testing.T) {
	configs, err := filepath.Glob(filepath.Join(repoRoot, "frontend", "tsconfig*.json"))
	if err != nil || len(configs) == 0 {
		t.Fatalf("no frontend/tsconfig*.json found (err: %v)", err)
	}
	strictOn := regexp.MustCompile(`"strict"\s*:\s*true`)
	strictOff := regexp.MustCompile(`"strict"\s*:\s*false`)
	enabled := false
	for _, config := range configs {
		content, err := os.ReadFile(config)
		if err != nil {
			t.Fatalf("reading %s: %v", config, err)
		}
		if strictOff.Match(content) {
			t.Errorf("%s turns strict mode off", config)
		}
		enabled = enabled || strictOn.Match(content)
	}
	if !enabled {
		t.Error(`no frontend/tsconfig*.json sets "strict": true`)
	}
}

func TestVersionsArePinnedExactly(t *testing.T) {
	t.Run("Go toolchain in backend/go.mod", func(t *testing.T) {
		pinnedGoVersion(t)
	})
	t.Run("Node in .nvmrc", func(t *testing.T) {
		pinnedNodeVersion(t)
	})
	t.Run("npm dependencies in frontend/package.json", func(t *testing.T) {
		for name, version := range npmVersions(t) {
			if !exactVersion.MatchString(version) {
				t.Errorf("%s is %q, want an exact version without a range", name, version)
			}
		}
	})
	t.Run("lockfile exists and is not ignored", func(t *testing.T) {
		const lockfile = "frontend/package-lock.json"
		if _, err := os.Stat(filepath.Join(repoRoot, lockfile)); err != nil {
			t.Fatalf("%s is missing: %v", lockfile, err)
		}
		if gitIgnores(t, lockfile) {
			t.Errorf("%s is ignored by git, so it cannot be committed", lockfile)
		}
	})
}

func TestMakefileHasTheDocumentedTargets(t *testing.T) {
	makefile := readFile(t, "Makefile")
	help, err := exec.Command("make", "--no-print-directory", "-C", repoRoot, "help").CombinedOutput()
	if err != nil {
		t.Fatalf("make help failed: %v\n%s", err, help)
	}
	for _, target := range []string{"help", "install", "dev", "test", "lint", "coverage", "build"} {
		if !regexp.MustCompile(`(?m)^` + target + `:`).MatchString(makefile) {
			t.Errorf("Makefile has no %q target", target)
		}
		if !regexp.MustCompile(`(?m)^\s*` + target + `\s`).Match(help) {
			t.Errorf("make help does not list %q:\n%s", target, help)
		}
	}
}

// Each check must be part of the target that promises it, so the test reads
// the commands make would run (a dry run) and the npm scripts they call.
func TestMakeTargetsRunTheRequiredChecks(t *testing.T) {
	scripts := npmScripts(t)

	tests := []struct {
		criterion string
		commands  string
		want      string
	}{
		{"make test uses the race detector", dryRun(t, "test"), "go test -race"},
		{"make test runs the frontend tests", dryRun(t, "test"), "npm test"},
		{"npm test runs Vitest", scripts["test"], "vitest run"},
		{"make lint runs go vet", dryRun(t, "lint"), "go vet ./..."},
		{"make lint checks Go formatting", dryRun(t, "lint"), "gofmt -l"},
		{"make lint runs golangci-lint", dryRun(t, "lint"), "golangci-lint@v"},
		{"make lint runs ESLint", dryRun(t, "lint"), "npm run lint"},
		{"npm run lint runs ESLint", scripts["lint"], "eslint"},
		{"make lint checks frontend formatting", dryRun(t, "lint"), "npm run format:check"},
		{"npm run format:check runs Prettier", scripts["format:check"], "prettier --check"},
		{"make lint runs the TypeScript type check", dryRun(t, "lint"), "npm run typecheck"},
		{"npm run typecheck runs tsc", scripts["typecheck"], "tsc"},
		{"make coverage writes the Go report", dryRun(t, "coverage"), "-coverprofile=coverage/coverage.out"},
		{"make coverage runs the frontend coverage", dryRun(t, "coverage"), "npm run coverage"},
		{"npm run coverage runs Vitest with coverage", scripts["coverage"], "vitest run --coverage"},
		{"make dev starts the Go server", dryRun(t, "dev-backend"), "go run ./cmd/server"},
		{"make dev starts the Vite dev server", dryRun(t, "dev-frontend"), "npm run dev"},
	}
	for _, tt := range tests {
		t.Run(tt.criterion, func(t *testing.T) {
			if !strings.Contains(tt.commands, tt.want) {
				t.Errorf("%q not found in:\n%s", tt.want, tt.commands)
			}
		})
	}
}

func TestCoverageLocationsAreDocumented(t *testing.T) {
	readme := readFile(t, "README.md")
	for _, location := range []string{"backend/coverage", "frontend/coverage"} {
		if !strings.Contains(readme, location) {
			t.Errorf("README.md does not mention %s", location)
		}
	}
}

func TestViteDevServerProxiesAPIToGoServer(t *testing.T) {
	config := readFile(t, "frontend/vite.config.ts")
	if !regexp.MustCompile(`proxy\s*:`).MatchString(config) {
		t.Error("frontend/vite.config.ts configures no dev server proxy")
	}
	if !regexp.MustCompile(`['"]/api['"]`).MatchString(config) {
		t.Error("frontend/vite.config.ts does not proxy /api")
	}
	// 8080 is the Go server's default port (cmd/server).
	if !strings.Contains(config, "http://localhost:8080") {
		t.Error("frontend/vite.config.ts does not proxy to the Go server on localhost:8080")
	}
}

func TestCIRunsOnPullRequestsWithPinnedToolVersions(t *testing.T) {
	workflows := readWorkflows(t)

	tests := []struct {
		criterion string
		pattern   string
	}{
		{"runs on pull requests", `(?m)^\s*pull_request\s*:|^on:.*\bpull_request\b`},
		{"runs lint and type check", `make lint`},
		{"runs tests with coverage", `make coverage`},
		{"uploads coverage reports as artifacts", `actions/upload-artifact@`},
		{
			"Go version matches the pinned one",
			`go-version-file:\s*['"]?backend/go\.mod|go-version:\s*['"]?` + regexp.QuoteMeta(pinnedGoVersion(t)) + `['"]?\s`,
		},
		{
			"Node version matches the pinned one",
			`node-version-file:\s*['"]?\.nvmrc|node-version:\s*['"]?` + regexp.QuoteMeta(pinnedNodeVersion(t)) + `['"]?\s`,
		},
	}
	for _, tt := range tests {
		t.Run(tt.criterion, func(t *testing.T) {
			if !regexp.MustCompile(tt.pattern).MatchString(workflows) {
				t.Errorf("no workflow in .github/workflows matches %s", tt.pattern)
			}
		})
	}
}

func TestGitignoreCoversGeneratedAndPrivateFiles(t *testing.T) {
	tests := []struct {
		category string
		path     string
	}{
		{"build output (frontend)", "frontend/dist/index.html"},
		{"build output (Go binary)", "backend/bin/server"},
		{"dependencies", "frontend/node_modules/react/package.json"},
		{"coverage output (frontend)", "frontend/coverage/index.html"},
		{"coverage output (backend)", "backend/coverage/coverage.out"},
		{"environment file", ".env"},
		{"environment file (local override)", "frontend/.env.local"},
	}
	for _, tt := range tests {
		t.Run(tt.category, func(t *testing.T) {
			if !gitIgnores(t, tt.path) {
				t.Errorf("%s is not ignored by git", tt.path)
			}
		})
	}
}

func readFile(t *testing.T, path string) string {
	t.Helper()
	content, err := os.ReadFile(filepath.Join(repoRoot, path))
	if err != nil {
		t.Fatalf("reading %s: %v", path, err)
	}
	return string(content)
}

func readWorkflows(t *testing.T) string {
	t.Helper()
	files, err := filepath.Glob(filepath.Join(repoRoot, ".github", "workflows", "*.y*ml"))
	if err != nil || len(files) == 0 {
		t.Fatalf("no workflow files in .github/workflows (err: %v)", err)
	}
	var all strings.Builder
	for _, file := range files {
		content, err := os.ReadFile(file)
		if err != nil {
			t.Fatalf("reading %s: %v", file, err)
		}
		all.Write(content)
		all.WriteString("\n")
	}
	return all.String()
}

// dryRun returns the commands `make <target>` would run, without running them.
func dryRun(t *testing.T, target string) string {
	t.Helper()
	out, err := exec.Command("make", "--no-print-directory", "-C", repoRoot, "-n", target).CombinedOutput()
	if err != nil {
		t.Fatalf("make -n %s: %v\n%s", target, err, out)
	}
	return string(out)
}

func npmScripts(t *testing.T) map[string]string {
	t.Helper()
	var manifest struct {
		Scripts map[string]string `json:"scripts"`
	}
	if err := json.Unmarshal([]byte(readFile(t, "frontend/package.json")), &manifest); err != nil {
		t.Fatalf("parsing frontend/package.json: %v", err)
	}
	return manifest.Scripts
}

// pinnedGoVersion returns the toolchain version from go.mod: the toolchain
// directive when present, otherwise the go directive. Both must be full
// major.minor.patch versions to count as pinned.
func pinnedGoVersion(t *testing.T) string {
	t.Helper()
	gomod := readFile(t, "backend/go.mod")
	if m := regexp.MustCompile(`(?m)^toolchain go(\d+\.\d+\.\d+)\s*$`).FindStringSubmatch(gomod); m != nil {
		return m[1]
	}
	if m := regexp.MustCompile(`(?m)^go (\d+\.\d+\.\d+)\s*$`).FindStringSubmatch(gomod); m != nil {
		return m[1]
	}
	t.Fatal("backend/go.mod pins no exact Go version (want `go 1.x.y` or `toolchain go1.x.y`)")
	return ""
}

func pinnedNodeVersion(t *testing.T) string {
	t.Helper()
	version := strings.TrimPrefix(strings.TrimSpace(readFile(t, ".nvmrc")), "v")
	if !regexp.MustCompile(`^\d+\.\d+\.\d+$`).MatchString(version) {
		t.Fatalf(".nvmrc holds %q, want an exact major.minor.patch version", version)
	}
	return version
}

// npmVersions returns every dependency and devDependency of the frontend with
// its version specifier.
func npmVersions(t *testing.T) map[string]string {
	t.Helper()
	var manifest struct {
		Dependencies    map[string]string `json:"dependencies"`
		DevDependencies map[string]string `json:"devDependencies"`
	}
	if err := json.Unmarshal([]byte(readFile(t, "frontend/package.json")), &manifest); err != nil {
		t.Fatalf("parsing frontend/package.json: %v", err)
	}
	versions := map[string]string{}
	for name, version := range manifest.Dependencies {
		versions[name] = version
	}
	for name, version := range manifest.DevDependencies {
		versions[name] = version
	}
	return versions
}

// gitIgnores reports whether git would ignore the path. The path does not
// have to exist.
func gitIgnores(t *testing.T, path string) bool {
	t.Helper()
	err := exec.Command("git", "-C", repoRoot, "check-ignore", "--quiet", path).Run()
	if err == nil {
		return true
	}
	var exit *exec.ExitError
	if errors.As(err, &exit) && exit.ExitCode() == 1 {
		return false
	}
	// Exit status 128: not a git work tree (a tarball or a build context).
	t.Skipf("git check-ignore %s: %v", path, err)
	return false
}
