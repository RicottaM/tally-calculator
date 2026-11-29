# Extending Tally with the workflow

The repository carries its own way of working, in `.claude/`. A change goes through four steps, each a command in Claude Code.

| Step | Command | What happens |
|---|---|---|
| 1 | `/spec <requirement>` | The requirement becomes a GitHub issue with testable acceptance criteria. |
| 2 | `/implement <issue>` | A branch, failing tests written from the criteria by an agent that never sees the implementation, then the code, the checks and a pull request. |
| 3 | `/review <pull request>` | A second agent, which never saw the implementation conversation, reviews the diff and leaves short inline comments. `/implement` runs this in rounds until a review comes back clean. |
| 4 | Merge | Always by a person. The configuration denies the merge command to the assistant. |

`/verify [base URL]` runs the smoke test against a running instance.

## Example: adding a modulo operation

1. `/spec add a modulo operation` writes the issue: the endpoint, its errors, the key and its shortcut.
2. `/implement <number>` then changes, in this order:
   - `api/openapi.yaml`, and the generated TypeScript types with `make generate`;
   - `backend/internal/calculator` (the function) and one line in `backend/internal/httpapi/routes.go`;
   - a key in `frontend/src/features/calculator/consts/keys.ts` and its entry in the keyboard map;
   - `scripts/smoke.sh`, so the new endpoint is checked on a running server.
3. A new error code fails the frontend type check until it has an entry in `frontend/src/api/errors/failureHandling.ts`.

## Where the rules live

- `CLAUDE.md`: what every task needs, and the settled decisions.
- `.claude/rules/backend.md` and `.claude/rules/frontend.md`: conventions and the folder structure of each layer, loaded only for matching files.
- `docs/design/DESIGN.md`: the source of truth for the UI.
