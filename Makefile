export GOTOOLCHAIN := go$(shell awk '/^go /{print $$2}' backend/go.mod)

export PORT ?= 8080

OPENAPI_TYPESCRIPT := npx --yes openapi-typescript@7.13.0
GOLANGCI_LINT := go run github.com/golangci/golangci-lint/v2/cmd/golangci-lint@v2.15.0

.DEFAULT_GOAL := help
.PHONY: help install dev dev-backend dev-frontend test lint coverage generate build

help: ## List the available targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F ':.*## ' '{printf "  %-10s %s\n", $$1, $$2}'

install: ## Install dependencies for both layers
	cd backend && go mod download
	cd frontend && npm ci

dev: ## Run the Go server (PORT, default 8080) and the Vite dev server (:5173) together
	@$(MAKE) -j2 dev-backend dev-frontend

dev-backend:
	cd backend && go run ./cmd/server

dev-frontend:
	cd frontend && npm run dev

test: ## Run all tests (Go with the race detector)
	cd backend && go test -race ./...
	cd frontend && npm test

lint: ## Lint, check formatting and type-check both layers
	cd frontend && npm run lint:api
	cd backend && go vet ./...
	cd backend && test -z "$$(gofmt -l .)" || (echo "gofmt needed on:"; gofmt -l .; exit 1)
	cd backend && $(GOLANGCI_LINT) run ./...
	cd frontend && npm run lint
	cd frontend && npm run format:check
	cd frontend && npm run typecheck

coverage: ## Write coverage reports to backend/coverage and frontend/coverage
	mkdir -p backend/coverage
	cd backend && go test -race -coverprofile=coverage/coverage.out ./...
	cd backend && go tool cover -html=coverage/coverage.out -o coverage/coverage.html
	cd backend && go tool cover -func=coverage/coverage.out | tail -n 1
	cd frontend && npm run coverage

generate: ## Regenerate TypeScript types from the OpenAPI contract
	cd frontend && $(OPENAPI_TYPESCRIPT) ../api/openapi.yaml --array-length --output src/api/schema.d.ts

build: ## Build the frontend bundle and the Go binary
	cd frontend && npm run build
	cd backend && go build -o bin/server ./cmd/server
