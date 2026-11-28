# Tally

A full-stack calculator with a paper tape: a React + TypeScript frontend that calls a Go REST API for every calculation. Built as a take-home assignment whose evaluators prioritize correctness, clarity and maintainability over extra features.

## Starting a session

You do not remember earlier sessions. The repository carries the memory. Before doing anything else:

1. Read this file, `PROMPTS.md`, `docs/prompts/kickoff-prompt.md` and `docs/design/DESIGN.md`.
2. Run `gh issue list --state all` and `gh pr list --state all` to see the plan and its progress.
3. Tell the user where the work stands (current phase, open issue or pull request, what is next), then continue from there.

## How we work

- The user is the engineer and final reviewer. **Never merge a pull request.** After `main` is bootstrapped, nothing reaches `main` except through a pull request the user merges.
- When something is ambiguous, or you disagree with a settled decision, stop and ask. Do not silently pick.
- Everything in the repository (files, commits, issues, pull requests) is in English. Reply to the user in the language they write in.
- Do not rely on memory for library versions, APIs or tool configuration formats. Check current official documentation, use the latest stable versions, pin them, and do not adopt a release less than two weeks old.
- Use the `gh` CLI for all GitHub operations. No MCP servers.
- Stage files by name. Never `git add -A` or `git add .`: a branch may not have the ignore rules yet.
- Write for people: pull request descriptions, review comments and replies are short and plain, the way a colleague would write them.
- The user must be able to explain every file. Prefer the obvious solution; in Go, prefer the standard library and plain idioms over abstractions.

### Workflow

One issue, one branch, one pull request, squash merge. Conventional Commits.

| Command | What it does |
|---|---|
| `/spec <requirement>` | Turns a requirement into a GitHub issue with testable acceptance criteria. |
| `/implement <issue>` | Branch, failing tests first (written by the `test-author` agent from the criteria), implementation, full checks, pull request, review. Then stops. |
| `/review <pull request>` | The `reviewer` agent reviews the diff against the criteria and conventions and leaves short inline comments. |
| `/verify [base URL]` | Runs the smoke test against a running instance (default: the local container). |

The two agents exist for context isolation: `test-author` never reads the implementation, so its tests check requirements; `reviewer` never sees the implementation conversation, so it judges the diff on its own.

Rules that hold in every change:

- Tests for a feature are written from the acceptance criteria and committed before the implementation.
- **Every bug fix starts with a failing regression test** that reproduces the bug, committed before the fix.
- Review findings are fixed in the same pull request before handing over.
- Responsive behavior is an acceptance criterion on every UI issue, not a task for the end.

### Build log

`PROMPTS.md` ends with a build log. When the user gives a significant instruction that changes scope, direction or a decision (not routine messages such as "continue"), append a row: date, phase or issue, the instruction in English close to their wording, and one line on what changed. Do not rewrite the earlier sections. Commit the log together with the related work.

## Settled decisions

Treat these as fixed. If you find a concrete problem with one, raise it instead of working around it.

### Architecture

- **The server is the single source of truth for arithmetic.** The frontend owns only the input state machine (digits, pending operator, sign, backspace) and never calculates.
- **Decimal arithmetic, not floats.** Numbers travel as strings in JSON in both directions. An established Go decimal library, with an explicit, documented precision and rounding policy for division, square root and power.
- **Stateless service, no database.** The tape lives in frontend state and is persisted to `localStorage`, validated when read back.
- **Contract first.** The OpenAPI specification in the repository is the single source of truth for the API, including error codes. TypeScript types are generated from it, never written by hand.
- **One deployable.** A multi-stage Docker image in which the Go binary serves the API and the embedded frontend build. Same origin in production; in development the Vite dev server proxies to the Go server. The router is built as a plain `http.Handler` so hosting is not tied to the container.

### API

- Versioned under `/api/v1`: one `POST` endpoint per operation (`/add`, `/subtract`, `/multiply`, `/divide`, `/power`, `/sqrt`, `/percent`), each taking named decimal strings and returning `{"result": "..."}`, plus a health endpoint.
- Operations: add, subtract, multiply, divide, power, square root, percent. Percent is unary: `x %` is `x / 100`.
- One error format for every failure: RFC 9457 problem details extended with a stable machine-readable `code`. One middleware produces it; handlers return typed errors. A panic yields a clean JSON 500. No internal details in messages.
- Input errors (division by zero, square root of a negative, invalid exponent, out-of-range result, invalid operand, malformed JSON) are distinguished from server errors by status code and `code`.

## Layer rules

Conventions that apply to one layer live in `.claude/rules/` and load only when you work on matching files. Keep this file for what every task needs, and put new layer-specific conventions there.

| File | Applies to |
|---|---|
| `.claude/rules/backend.md` | `backend/**/*` |
| `.claude/rules/frontend.md` | `frontend/**/*` |

If you review or plan a change without opening its files (for example from a diff), read the rule files for the paths it touches.

## Quality bar

Readable before clever. Small functions with one job. Each piece of knowledge lives in exactly one place: the contract, the tokens, the error codes. Names say what things are. No dead code and no TODO without an issue. **No comments in code**: when code needs explaining, rename or restructure it until it does not. The only exceptions are directives a tool reads (`//go:embed`, `//nolint`, `eslint-disable`), and each of those is a last resort. No premature abstraction: this is a small app and should look like one.

**Keep files under about 150 lines.** A file that grows past that usually holds more than one responsibility: split it along that line, not at an arbitrary point. Exceptions are files where length is not complexity: generated code, the OpenAPI specification, lockfiles, and tables of test cases. Anything else over the limit needs a reason you could say out loud.

## Commands

The Makefile is the single entry point. It is created by the scaffold issue; until then these targets do not exist.

| Target | Purpose |
|---|---|
| `make install` | Install dependencies for both layers |
| `make dev` | Run the Go server and the Vite dev server |
| `make test` | Run all tests (Go with the race detector) |
| `make lint` | Lint and type-check both layers |
| `make coverage` | Produce coverage reports for both layers |
| `make generate` | Regenerate TypeScript types from the OpenAPI contract |
| `make build` | Build the frontend and the Go binary |
| `make docker-build` / `make docker-run` | Build and run the image |
| `make smoke` | Smoke test a running instance (`BASE_URL` overrides the default) |

Before opening a pull request, `make lint` and `make test` must pass.
