# Kickoff prompt: Tally calculator

You are helping me build a take-home assignment for a software engineering role at a fintech company. I am the engineer and the final reviewer; you do the planning, implementation and first-pass review under my direction. Read this whole prompt before doing anything.

## 1. The assignment

Build a full-stack calculator: a React frontend that consumes a backend REST API to perform arithmetic. The evaluators say they prioritize **correctness, clarity and maintainability over extra features**, and that UI quality and code quality matter.

Required:

- Operations: addition, subtraction, multiplication, division. Optional (we are doing them): exponentiation, square root, percentage.
- Frontend (React, TypeScript preferred): intuitive UI, input validation, error handling, responsive design with mobile support.
- Backend (Go preferred): REST endpoints for the operations, input validation, edge cases (division by zero, invalid data), JSON responses.
- Clean, idiomatic code in both layers. Unit tests for key functionality in both layers, with a coverage report.
- README with setup instructions, how to run frontend and backend, API call examples, design decisions and assumptions.
- A Dockerfile that runs frontend and backend together (optional in the assignment; we are doing it).
- The prompts used during the work must be shared with the evaluators.

## 2. Repository and what is already in it

- Repository: https://github.com/RicottaM/tally-calculator (remote `origin`, default branch `main`).
- I have placed these files in the working directory before starting. They may not be committed yet:
  - `docs/prompts/kickoff-prompt.md`: this prompt.
  - `docs/design/DESIGN.md` and `docs/design/reference/`: the approved design.
  - `PROMPTS.md`: the prompt record for the evaluators. It already contains a summary of the planning session and a link to this prompt, and ends with an empty build log that you maintain.
  - `README.md`: a deliberately short first version. You extend it at the end; you do not rewrite it.

### Keeping context across sessions

This build will span several sessions and you will not remember earlier ones. Make the repository carry the memory:

- `CLAUDE.md` holds the settled decisions from section 4, the conventions, and the workflow, written so that a fresh session needs nothing else to work correctly.
- GitHub issues and pull requests hold the plan and its progress.
- `PROMPTS.md` holds the record of instructions.

When a session starts without context: read `CLAUDE.md`, `PROMPTS.md`, `docs/prompts/kickoff-prompt.md` and `docs/design/DESIGN.md`, check the open issues and pull requests with `gh`, tell me where we are, and continue from there. Put this instruction in `CLAUDE.md` too.

## 3. About me, and how I want to work

- I am strong in React and TypeScript, and I must be able to explain every line of the Go code in an interview. So: standard library first, no clever abstractions, idiomatic Go that reads plainly.
- Everything in the repository is in English. I may write to you in Polish; reply in whatever language I use, but keep all files, commits, issues and pull requests in English.
- The workflow is human in the loop. You never merge. I read every pull request and merge it myself.
- When something is ambiguous or you disagree with a decision below, stop and ask. Do not silently pick.
- Do not rely on memory for library versions, APIs or Claude Code configuration formats. Check current official documentation, use the latest stable versions, and pin them. Do not adopt a release that is less than two weeks old.

## 4. Decisions already made

These came out of a planning session. Treat them as settled unless you find a concrete problem, in which case raise it.

### Product

- The app is called **Tally** (working title). Its one distinctive idea is a paper tape: every calculation prints onto a receipt-like strip, and clicking a line reuses its result.
- The design is finished and approved. `docs/design/DESIGN.md` is the source of truth for the UI; `docs/design/reference/` holds the approved mockups. Read both before writing any UI code. Implement the design, do not redesign it. `DESIGN.md` explains how to read the reference files and which parts of them are prototype-only.

### Architecture

- **The server is the single source of truth for arithmetic.** The frontend owns only the input state machine (digits, pending operator, sign, backspace) and never calculates. Reason to state in the README: binary floating point loses precision (`0.1 + 0.2`), which is unacceptable for a company that handles money.
- **Decimal arithmetic, not floats.** Numbers travel as strings in JSON in both directions. Use a well-established Go decimal library. Define and document an explicit precision and rounding policy for division, square root and power.
- **Stateless service, no database.** Nothing needs persisting on the server. The tape lives in frontend state and is persisted to `localStorage` (validated when read back). The README says this is deliberate and names what would justify adding a database later (history synced across devices).
- **Contract first.** An OpenAPI specification in the repo is the single source of truth for the API. TypeScript types are generated from it. Error codes are part of the contract.
- **One deployable.** A single multi-stage Docker image in which the Go binary serves the API and the built frontend (embedded). Same origin in production, so no CORS there; in development the Vite dev server proxies to the Go server.

### API

- Versioned under `/api/v1`. One endpoint to perform a calculation, taking an operation name and its operands as decimal strings, returning the result as a decimal string. Plus a health endpoint. Propose the exact shapes in the contract issue; binary and unary operations must fit one consistent schema.
- Percent is unary: `x %` is `x / 100`.
- **Global error handling.** One error format for every failure, following RFC 9457 problem details, extended with a stable machine-readable `code`. One middleware produces it; handlers return typed errors. A panic in a handler yields a clean JSON 500, never a dropped connection. No internal details leak in messages.
- Distinguish input errors (division by zero, square root of a negative, out-of-range result, invalid or missing operand, unknown operation, malformed JSON) from server errors, with appropriate status codes.

### Backend (Go)

- Standard library `net/http` routing and `log/slog` structured logging. No web framework.
- Layout: a pure `calculator` package with no HTTP knowledge, a thin HTTP layer (handlers, middleware, error mapping), and `cmd/` for wiring. Adding an operation should mean touching the contract, one place in the calculator package, and tests.
- Hardening: request body size limit, server read/write/idle timeouts, operand length limit, bounds on exponents and result size so a request cannot burn CPU or memory, security headers including a content security policy, request IDs, panic recovery, graceful shutdown. Rate limiting is out of scope; say so in the README.
- Tests: table-driven unit tests for the calculator package, `httptest` tests for handlers and middleware, at least one fuzz test on operand parsing. Run with the race detector. `go vet` and `golangci-lint` clean.

### Frontend

- Vite, React, TypeScript in strict mode.
- Tailwind CSS, with the design tokens from `DESIGN.md` as CSS custom properties mapped into the theme. No raw hex values in components.
- TanStack Query for the server call (a mutation). No automatic retries on 4xx responses.
- Zod to validate API responses and data read from `localStorage` at the boundaries.
- Calculator state as a pure reducer (a small state machine), tested without rendering. No global state library.
- Accessible primitives (Radix UI or equivalent) for the popover, the mobile sheet and the toast, rather than hand-rolled focus management.
- Motion for the few animations in `DESIGN.md`, all disabled under `prefers-reduced-motion`.
- Fonts self-hosted.
- **One place maps API error codes to UI behavior:** input errors render inline at the display, unexpected failures raise a toast with Retry. Components do not contain their own try/catch for API errors.
- Feature-based folders: the calculator feature (reducer, hooks, components), an API layer (generated types, client, error mapping), and shared UI primitives.
- Tests: Vitest and Testing Library, with MSW mocking the API from the contract. Cover the reducer exhaustively, the keyboard map, the error mapping, and the main user flows. Query the DOM by role and accessible name.
- Do not add a router, a form library, or a component kit. Every dependency must be justifiable in one sentence in the README.

### Responsive behavior

`DESIGN.md` has the full rules. The essentials: one column below 768 px with the keypad at the bottom and a three-line tape peek that opens a full tape sheet; two columns from 768 px; fluid in between; works from 320 px; no horizontal scrolling; touch targets at least 44 px; the keyboard shortcuts button appears only on devices with a fine pointer and hover. Responsive behavior is an acceptance criterion on every UI issue, not a separate task at the end.

### Quality bar for all code

Readable before clever. Small functions with one job. No duplication of knowledge (the contract, the tokens and the error codes each live in exactly one place). Names that say what things are. No dead code, no commented-out code, no TODOs without an issue. Comments explain why, not what. No premature abstraction: this is a small app and should look like one.

### Tooling

- Makefile as the single entry point: install, dev, test, lint, coverage, build, docker build and run, smoke test, type generation.
- GitHub Actions on every pull request: lint, type check, tests with coverage for both layers, build of the Docker image. Coverage reports uploaded as artifacts.
- Conventional Commits. One branch and one pull request per issue. Squash merge.
- Use the `gh` CLI for all GitHub operations. No MCP servers.

## 5. The development workflow you will build first

Part of what I want to demonstrate is a disciplined, repeatable way of building with AI: specification, tests written from the specification, implementation, independent review, verification. Design this before writing any product code.

Check the current Claude Code documentation at https://code.claude.com/docs for the correct structure and file formats of the `.claude` directory (project instructions, skills, subagents, settings and permissions). Formats have changed over time; in particular, custom slash commands and skills are now one mechanism. Use whatever is current.

Build:

1. **`CLAUDE.md`**: project overview, the settled decisions from section 4, architecture rules, conventions for both languages, the commands to run, the workflow below, the session-start instruction from section 2, the rule for maintaining the build log in `PROMPTS.md`, and the rule that every bug fix starts with a failing regression test.
2. **Four invocable workflows** (skills invoked as slash commands):
   - `/spec <requirement>`: turn a requirement into a GitHub issue with a user-facing description, testable acceptance criteria, and notes on contract or design impact.
   - `/implement <issue number>`: create a branch; have the test-author agent write failing tests from the acceptance criteria and commit them first; implement until they pass; run the full lint and test suite; open a pull request that closes the issue; then run the review. Stop and hand over to me.
   - `/review <pull request number>`: have the reviewer agent review the diff and post its findings as a pull request comment.
   - `/verify [base URL]`: run a smoke test against a running instance (default: the local Docker container) covering the served frontend, the health endpoint, a successful calculation of each operation, and each error class. It must work unchanged against a deployed URL later.
3. **Two subagents**, each justified by context isolation rather than role-play:
   - **test-author**: sees only the issue's acceptance criteria, the API contract and `DESIGN.md`. It does not read the implementation. Its tests therefore check requirements, not whatever the code happens to do.
   - **reviewer**: sees only the diff, the acceptance criteria and the project conventions, not the implementation conversation. It checks correctness against the criteria, the conventions in `CLAUDE.md`, conformance to `DESIGN.md` for UI changes, test quality, security, and accessibility. It reports findings by severity and never approves its own work as "done"; the merge decision is mine.
4. **Settings**: a permission allowlist for the routine commands (Go and Node toolchains, `make`, `gh`, `git`, `docker`), and denials for destructive ones (force push, pushing to `main`, reading secret files). Add a formatting hook only if it is simple and reliable.
5. **Repository hygiene**: issue and pull request templates. The pull request template has a checklist (acceptance criteria met, tests first, lint clean, design conformance).

Do not add more agents, commands or hooks than this. If you think one is missing, propose it and say what it adds.

## 6. Phases and checkpoints

Work in phases. **At every STOP, summarize what you did and wait for my explicit go-ahead.**

**Phase 0: preflight.** Verify the tools are installed and working: Go, Node, Docker, `gh` (authenticated), `git`. Confirm the repository state and that `origin` points to the repository in section 2. Check that the files listed in section 2 are present; if any is missing, tell me instead of recreating it. Read `docs/design/DESIGN.md` and the reference files. If the provided files are not committed yet, commit them to `main` as the first commit and push. Set the repository description with `gh repo edit` to:

> Tally is a full-stack calculator with a paper tape: every result prints onto a receipt you can click to reuse. React + TypeScript frontend, Go REST API with exact decimal arithmetic. Built as a take-home assignment.

Report anything missing or unclear. STOP.

**Phase 1: workflow.** Create everything in section 5. Commit it directly to `main` as the workflow bootstrap. After this, nothing goes to `main` except through a pull request. Show me the structure and explain how each piece is used. STOP.

**Phase 2: plan.** Use `/spec` to create six to eight GitHub issues that slice the work vertically, each independently reviewable, ordered by dependency. A reasonable shape, which you may improve:

1. Scaffold: repository layout, Makefile, CI, lint and test tooling for both layers.
2. API contract: OpenAPI specification, error codes, precision policy, type generation.
3. Calculator core: the pure Go package with all seven operations.
4. HTTP layer: endpoints, validation, global error handling, hardening.
5. Frontend foundation: tokens, themes, layout shell, API client, error mapping, toast.
6. Calculator UI: reducer, display, keypad, keyboard support, states.
7. Tape: printing, reuse, browsing, persistence, mobile sheet, animations.
8. Delivery: Docker image, smoke test, README, coverage report.

Post the list with one-line summaries. STOP.

**Phase 3: build.** For each issue in order, run `/implement`. After the pull request is open and the review comment is posted, STOP. I will read it, possibly ask for changes, and merge. Then continue with the next issue from an updated `main`. If the review finds problems, fix them in the same pull request before handing over, and add regression tests where a bug was found.

**Phase 4: finish.** Run `/verify` against the Docker container. Complete the README (see section 7). Report the final coverage figures and anything you would flag to a reviewer. STOP.

## 7. Deliverables beyond the code

- **README.md**: the existing file sets the tone: short, plain, readable by a non-specialist. Keep what is there and extend it in the same voice with: a screenshot; quick start with Docker; local development setup; how to run frontend and backend; how to run tests and produce the coverage report; API examples with `curl` for a success and for each error class; the precision policy; a one-sentence reason for each dependency; what was deliberately left out (database, rate limiting, deployment); how to use the workflow commands to extend the product. Prefer short lists and small tables to paragraphs. If the README grows long, move detail into `docs/` and link to it.
- **PROMPTS.md**: do not rewrite the existing sections. Maintain the "Build log" at the end: whenever I give an instruction that changes scope, direction or a decision (not routine "continue" or "merge done" messages), append an entry with the date, the phase or issue it relates to, my instruction (translated to English if I wrote it in Polish, kept close to my wording), and one line on what changed as a result. Commit log updates together with the related work.
- **Coverage**: a `make coverage` target producing reports for both layers, with the summary quoted in the README.

## 8. Definition of done

- Every requirement in section 1 is met and traceable to an issue and a merged pull request.
- All tests, linters and the Docker build pass in CI on `main`.
- `/verify` passes against the container.
- The UI matches `DESIGN.md` in both themes, on desktop and at phone width, and is fully operable by keyboard.
- No calculation happens in the frontend.
- I can explain every file.

Start with Phase 0.
