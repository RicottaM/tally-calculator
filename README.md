# Tally

A calculator with a paper tape. Every result prints onto a receipt, and clicking a line puts it back into the display.

Built as a take-home assignment: a React frontend that talks to a Go REST API.

## What it does

- Add, subtract, multiply, divide, power, square root, percent
- Exact decimal results: `0.1 + 0.2` is `0.3`
- Full keyboard support
- Light and dark theme, desktop and mobile
- Clear error messages for things like dividing by zero

## How it's built

| Layer | Stack |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind, TanStack Query |
| Backend | Go standard library |
| Contract | OpenAPI, with TypeScript types generated from it |
| Delivery | One Docker image serving both |

## Design decisions

- **The server does the math.** Browsers use floating point, which loses precision. The API uses decimal arithmetic and sends numbers as strings.
- **No database.** Calculations are stateless. The tape is kept in the browser.
- **Contract first.** One OpenAPI file defines the API and its error codes, so frontend and backend cannot drift apart.
- **Two kinds of errors.** Mistakes in the input show next to the display. Unexpected failures show as a toast with a retry.

## Development

You need Go, Node 24 (24.15 or newer) and `make`. Exact versions are pinned in `backend/go.mod`, `.nvmrc` and `frontend/package.json`; `make` fetches the pinned Go toolchain by itself, and `npm` refuses an unsupported Node.

```sh
make install   # dependencies for both layers
make dev       # Go server on :8080, Vite on :5173 (forwards /api to the Go server)
make test      # all tests, Go with the race detector
make lint      # linters, formatting and type check
make coverage  # reports in backend/coverage/ and frontend/coverage/
make build     # frontend bundle and Go binary
make generate  # TypeScript types from api/openapi.yaml
```

`make help` lists every target.

## How it was made

With an AI-assisted workflow, kept in `.claude/`: each feature starts as an issue with acceptance criteria, tests are written from those criteria first, and every change goes through a pull request that I reviewed and merged myself. My main backend stack is Node with TypeScript and NestJS; before this I had only brief exposure to Go, in one project.

The prompts are in [PROMPTS.md](PROMPTS.md). The design spec is in [docs/design/DESIGN.md](docs/design/DESIGN.md).
