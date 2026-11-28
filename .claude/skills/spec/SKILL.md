---
name: spec
description: Turn a requirement into a GitHub issue with testable acceptance criteria
argument-hint: <requirement>
disable-model-invocation: true
---

Turn this requirement into one GitHub issue: $ARGUMENTS

1. Read `CLAUDE.md`. Read `docs/design/DESIGN.md` if the requirement touches the UI, and the OpenAPI specification if it touches the API.
2. Check `gh issue list --state all` so the issue does not duplicate or contradict an existing one.
3. If the requirement is ambiguous or conflicts with a settled decision in `CLAUDE.md`, stop and ask before writing anything.
4. Write the issue using the structure of `.github/ISSUE_TEMPLATE/feature.md`:
   - **What and why**: plain words, from the point of view of the person using or evaluating the app.
   - **Acceptance criteria**: a checklist. Each item is observable from outside the code (an HTTP response, something on screen, a command that passes) and testable on its own. Include error cases. For UI work include responsive behavior and keyboard and screen-reader behavior.
   - **Contract impact** and **Design impact**: the exact endpoints, error codes or `DESIGN.md` sections involved, or "none".
   - **Out of scope** and **Depends on** (issue numbers).
5. Keep the slice small enough to review in one sitting. If it is not, propose a split instead of creating one large issue.
6. Create it with `gh issue create` and the label `feature` (create the label if it does not exist). Report the issue number and URL.

Do not write code.
