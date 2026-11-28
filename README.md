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
- **Two kinds of errors.** Mistakes in the input show next to the display. Unexpected failures show as a red toast; the input is kept, so pressing `=` tries again.

### Frontend dependencies

| Dependency | Why it is here |
|---|---|
| Tailwind CSS | Styles written against the design tokens, with no hand-kept stylesheet per component. |
| TanStack Query | One mutation with loading and error state, and one place to handle every API failure. |
| Zod | Checks what the API and `localStorage` return before the app trusts it. |
| Radix UI | Accessible toast, popover and sheet without writing focus and screen-reader handling by hand. |
| i18next, react-i18next | All copy in one file with typed keys, so no text is hard-coded in a component. |
| Fontsource (IBM Plex) | The two typefaces served from the app itself, with no request to a font CDN. |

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
make smoke     # call every endpoint of a running server
```

`make help` lists every target.

## API

One endpoint per operation, under `/api/v1`: `add`, `subtract`, `multiply`, `divide`, `power`, `sqrt`, `percent`. Numbers go in and come out as strings.

```sh
curl -X POST localhost:8080/api/v1/divide \
  -H 'Content-Type: application/json' \
  -d '{"a": "129.99", "b": "4"}'
# {"result":"32.4975"}

curl -X POST localhost:8080/api/v1/divide \
  -H 'Content-Type: application/json' \
  -d '{"a": "8", "b": "0"}'
# 422 {"type":"about:blank","title":"Unprocessable Content","status":422,
#      "code":"division_by_zero","detail":"Cannot divide by zero."}
```

The full contract, with every error code and the rounding rules, is in [api/openapi.yaml](api/openapi.yaml). `make smoke` checks every endpoint of a running server against it.

## How it was made

With an AI-assisted workflow, kept in `.claude/`: each feature starts as an issue with acceptance criteria, tests are written from those criteria first, and every change goes through a pull request that I reviewed and merged myself. My main backend stack is Node with TypeScript and NestJS; before this I had only brief exposure to Go, in one project.

The prompts are in [PROMPTS.md](PROMPTS.md). The design spec is in [docs/design/DESIGN.md](docs/design/DESIGN.md).
