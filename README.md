# Tally

A calculator with a paper tape. Every result prints onto a receipt, and clicking a line puts it back into the display.

Built as a take-home assignment: a React frontend that talks to a Go REST API.

Try it: https://tally-calculator-jet.vercel.app

![Tally: the paper tape on the left, the calculator on the right](docs/images/tally.png)

## Run it

With Docker:

```sh
docker build --tag tally .
docker run --rm --publish 8080:8080 tally
```

Then open http://localhost:8080. The same two steps are `make docker-build` and `make docker-run`. One image serves the page and the API on one port, so there is nothing else to configure.

### On Vercel

Vercel has no containers, but it runs a Go server, and this one already serves its own frontend. Import the repository, set the project's Root Directory to `backend` and its Node.js version to 24.x, and deploy. From then on every merge to `main` is deployed and every pull request gets a preview. `backend/vercel.json` holds the rest: it installs the frontend's dependencies and runs the same `make build` as everywhere else. Nothing in the application changes, and the smoke test passes against the public address: `BASE_URL=https://tally-calculator-jet.vercel.app make smoke`.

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
- **One deployable.** The Go binary has the built frontend embedded and serves it next to the API. Same origin, so no CORS, and the final image holds nothing but that binary, running as a non-root user.
- **Two kinds of errors.** Mistakes in the input show next to the display. Unexpected failures show as a red toast; the input is kept, so pressing `=` tries again.

### Precision and assumptions

Where the assignment left something open, this is what I chose:

- **Numbers** are decimal strings with at most 20 digits before and 20 after the point. No exponent notation.
- **Results** are exact when they fit in 20 decimal places. Division, square root and negative powers are rounded to 20 places, half away from zero. Trailing zeros are dropped.
- **A result with more than 20 whole digits** is an error (`result_out_of_range`), not a rounded or scientific value.
- **Percent** is unary: `x %` is `x / 100`, so `200 × 10 %` is `200 × 0.1`.
- **Power** takes a whole exponent from −1000 to 1000. `0^0` is `1`; zero to a negative power is a division by zero.
- **A request body** may be at most 1024 bytes, and must hold exactly the fields of its endpoint.
- **The display** shows up to 12 digits; the tape and the next calculation always use the full value.

### Dependencies

| Dependency | Why it is here |
|---|---|
| shopspring/decimal | Exact decimal arithmetic in Go; the only backend dependency. |
| React | The UI is a small tree of components over one reducer. |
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

To work on one side only: `make dev-backend` runs the API on :8080, and `make dev-frontend` runs Vite on :5173. `make build` followed by `./backend/bin/server` runs the production build without Docker. With an image running, `make smoke` checks the page, one calculation per operation and one request per error code; `BASE_URL` points it elsewhere.

### Tests and coverage

`make test` runs everything. `make coverage` writes HTML reports to `backend/coverage/` and `frontend/coverage/`, and CI uploads both.

| Layer | Statements covered |
|---|---|
| Go, `internal/calculator` | 96.7% |
| Go, `internal/httpapi` | 97.3% |
| Frontend | 99.2% |

The Go total reads 85.6% because `cmd/server` is tested by starting the real binary, which the coverage tool does not see.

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

There is a `curl` example for every operation and every error code in [docs/api.md](docs/api.md). The full contract, with the rounding rules, is in [api/openapi.yaml](api/openapi.yaml), and `make smoke` checks a running server against it.

## What was left out

- **A database.** Nothing is shared between users, and the tape is private to a browser. Accounts, or a tape that follows you across devices, would justify one.
- **Rate limiting.** The service holds no state worth protecting. If the public deployment were abused, the limit would go at the platform's edge, not in this code.
- **Checks after a deployment.** CI smoke tests the image before a merge, and Vercel deploys after one, but nothing runs the smoke test against the public address automatically. With real users that would be the next step.
- **Compression of static files.** The server sends them as they are. In front of real traffic a proxy or CDN does this better than application code; without one, gzip in the file handler would be the next step.
- **More languages.** All copy already goes through one translation file, so adding one is a file, not a refactor.

## How it was made

With an AI-assisted workflow, kept in `.claude/`: each feature starts as an issue with acceptance criteria, tests are written from those criteria first, and every change goes through a pull request that I reviewed and merged myself. My main backend stack is Node with TypeScript and NestJS; before this I had only brief exposure to Go, in one project.

The prompts are in [PROMPTS.md](PROMPTS.md). The design spec is in [docs/design/DESIGN.md](docs/design/DESIGN.md). [docs/workflow.md](docs/workflow.md) shows how to use the same commands to extend the product.
