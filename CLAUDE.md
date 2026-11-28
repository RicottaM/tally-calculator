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
- The user must be able to explain every file. Prefer the obvious solution; in Go, prefer the standard library and plain idioms over abstractions.

### Workflow

One issue, one branch, one pull request, squash merge. Conventional Commits.

| Command | What it does |
|---|---|
| `/spec <requirement>` | Turns a requirement into a GitHub issue with testable acceptance criteria. |
| `/implement <issue>` | Branch, failing tests first (written by the `test-author` agent from the criteria), implementation, full checks, pull request, review. Then stops. |
| `/review <pull request>` | The `reviewer` agent reviews the diff against the criteria and conventions and posts its findings as a comment. |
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

- Versioned under `/api/v1`: one calculation endpoint (operation name plus operands as decimal strings, result as a decimal string) and a health endpoint. Binary and unary operations share one schema.
- Operations: add, subtract, multiply, divide, power, square root, percent. Percent is unary: `x %` is `x / 100`.
- One error format for every failure: RFC 9457 problem details extended with a stable machine-readable `code`. One middleware produces it; handlers return typed errors. A panic yields a clean JSON 500. No internal details in messages.
- Input errors (division by zero, square root of a negative, out-of-range result, invalid or missing operand, unknown operation, malformed JSON) are distinguished from server errors by status code and `code`.

### Backend (Go)

- `net/http` routing and `log/slog` logging. No web framework.
- Layout: a pure `calculator` package with no HTTP knowledge, a thin HTTP layer (handlers, middleware, error mapping), and `cmd/` for wiring. Adding an operation touches the contract, one place in `calculator`, and tests.
- Hardening: request body size limit; read, write and idle timeouts; operand length limit; bounds on exponents and result size; security headers including a content security policy; request IDs; panic recovery; graceful shutdown. Rate limiting is out of scope.
- Tests: table-driven unit tests for `calculator`, `httptest` tests for handlers and middleware, at least one fuzz test on operand parsing. Race detector on. `go vet` and `golangci-lint` clean.

### Frontend

- Vite, React, TypeScript in strict mode.
- Tailwind CSS with the tokens from `DESIGN.md` as CSS custom properties mapped into the theme. **No raw hex values in components.**
- TanStack Query for the calculation (a mutation). No automatic retries on 4xx.
- Zod validates API responses and data read from `localStorage`.
- Calculator state is a pure reducer, tested without rendering. No global state library.
- Accessible primitives (Radix UI or equivalent) for the popover, the mobile sheet and the toast.
- Motion for the animations in `DESIGN.md`, all disabled under `prefers-reduced-motion`.
- Fonts are self-hosted.
- **One place maps API error codes to UI behavior**: input errors render inline at the display, unexpected failures raise a toast with Retry. Components contain no try/catch for API errors.
- Feature-based folders: the calculator feature (reducer, hooks, components), an API layer (generated types, client, error mapping), shared UI primitives.
- Tests: Vitest and Testing Library, MSW mocking the API from the contract. Reducer covered exhaustively, plus the keyboard map, the error mapping and the main user flows. Query by role and accessible name.
- No router, form library or component kit. Every dependency must be justifiable in one sentence in the README.

### Design

`docs/design/DESIGN.md` is the source of truth for the UI. Read it, and the mockups in `docs/design/reference/`, before writing UI code. Implement the design; do not redesign it. The mockups are canvas exports: take values and interaction logic from them, never their runtime tags or their in-browser float arithmetic. When the specification and a mockup disagree, the specification wins.

Responsive essentials: one column below 768 px with the keypad at the bottom and a three-line tape peek that opens a full tape sheet; two columns from 768 px; fluid in between; works from 320 px; no horizontal scrolling; touch targets at least 44 px; the keyboard shortcuts button only on devices with a fine pointer and hover.

## Quality bar

Readable before clever. Small functions with one job. Each piece of knowledge lives in exactly one place: the contract, the tokens, the error codes. Names say what things are. No dead code, no commented-out code, no TODO without an issue. Comments explain why, not what. No premature abstraction: this is a small app and should look like one.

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
