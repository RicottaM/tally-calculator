---
paths:
  - "backend/**/*"
---

# Backend (Go)

- `net/http` routing and `log/slog` logging. No web framework.
- Layout: a pure `calculator` package with no HTTP knowledge, a thin HTTP layer (handlers, middleware, error mapping), and `cmd/` for wiring. Adding an operation touches the contract, one place in `calculator`, and tests.
- Hardening: request body size limit; read, write and idle timeouts; operand length limit; bounds on exponents and result size; security headers including a content security policy; request IDs; panic recovery; graceful shutdown. Rate limiting is out of scope.
- Tests: table-driven unit tests for `calculator`, `httptest` tests for handlers and middleware, at least one fuzz test on operand parsing. Race detector on. `go vet` and `golangci-lint` clean.

## Conventions

- Errors are values: return them, wrap with `fmt.Errorf("...: %w", err)` when adding context, compare with `errors.Is` and `errors.As`. Never panic for an expected failure.
- `main` only wires things together and exits; anything that defers lives in a function it calls.
- Pass `context.Context` as the first parameter to anything that does I/O or may need cancelling.
- Accept interfaces only where a second implementation or a test needs one. Do not add an interface for a single implementation.
- Packages under `internal/` are named for what they provide (`calculator`), never `utils` or `helpers`.
- Tests sit next to the code, are table-driven, and compare decimal results as strings.
