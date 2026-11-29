---
paths:
  - "backend/**/*"
---

# Backend (Go)

- `net/http` routing and `log/slog` logging. No web framework.
- Layout: a pure `calculator` package with no HTTP knowledge, a thin HTTP layer (handlers, middleware, error mapping), and `cmd/` for wiring. Adding an operation touches the contract, one function in `calculator`, one route, and tests.
- Hardening: request body size limit; read, write and idle timeouts; operand length limit; bounds on exponents and result size; security headers including a content security policy; request IDs; panic recovery; graceful shutdown. Rate limiting is out of scope.
- Tests: table-driven unit tests for `calculator`, `httptest` tests for handlers and middleware, at least one fuzz test on operand parsing. Race detector on. `go vet` and `golangci-lint` clean.

## Decimal arithmetic

- Library: `github.com/shopspring/decimal`. Do not use `float64` or `math/big.Float` for any value.
- The precision policy is defined in `api/openapi.yaml` and nowhere else.
- Use the library's rounding variants (`DivRound`, `SqrtRound`, `Round`), which round half away from zero. Do not rely on its package-level precision variables.
- Validate operands against the contract's pattern before parsing: the library also accepts forms the contract rejects (`1e3`, `+5`, `.5`).

## Reusable building blocks

Write each of these once and use it everywhere. Do not add others without a second caller.

- **Handler adapter.** Handlers are `func(w http.ResponseWriter, r *http.Request) error`. One adapter wraps them into `http.Handler` and is the only code that writes an error response.
- **Typed errors with a code.** Domain failures are sentinel errors in `calculator` (`ErrDivisionByZero`, ...), matched with `errors.Is`. One table maps each to its contract code and status. Every error response carries the code as well as a message; logs record the code too.
- **`decodeJSON` and `writeJSON`.** One strict decoder (size limit, unknown fields rejected, no trailing data) and one encoder, shared by every endpoint.
- **Middleware.** Every middleware is `func(http.Handler) http.Handler`; one `chain` helper applies them in order.
- **Constructor injection.** Dependencies (logger, configuration) are passed to constructors such as `NewHandler(...)`. No package-level state.
- **Configuration.** One struct, loaded and validated once at startup.

## Project structure

```
backend/
  cmd/server/            main: wiring, startup, graceful shutdown
  internal/calculator/   the arithmetic; knows nothing about HTTP
  internal/httpapi/      routes, request decoding, error responses, middleware, configuration, static files
  internal/web/          the built frontend, embedded into the binary (`dist/` is filled by `make build`)
```

- Dependencies point one way: `cmd/server` → `httpapi` → `calculator`. `httpapi` takes the frontend as an `fs.FS`, so it does not import `web` and tests pass their own files.
- A package is split into files by responsibility, one concern per file (`routes.go`, `json.go`, `problem.go`, one file per middleware). A new concern gets a new file, not a longer one.
- Do not create packages named after layers (`controllers`, `services`, `models`) or sub-packages for a handful of files. A new package needs a second consumer or a clear boundary.

## Conventions

- Errors are values: return them, wrap with `fmt.Errorf("...: %w", err)` when adding context, compare with `errors.Is` and `errors.As`. Never panic for an expected failure.
- `main` only wires things together and exits; anything that defers lives in a function it calls.
- Pass `context.Context` as the first parameter to anything that does I/O or may need cancelling.
- Accept interfaces only where a second implementation or a test needs one. Do not add an interface for a single implementation.
- Packages under `internal/` are named for what they provide (`calculator`), never `utils` or `helpers`.
- Tests sit next to the code, are table-driven, and compare decimal results as strings.
