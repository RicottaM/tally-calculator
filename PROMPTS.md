# Prompts

The assignment asks for the prompts used during the work. This file is that record, in three parts:

1. **Planning session.** A conversation with an AI assistant (Claude) before any code existed, where the plan, the stack and the design were worked out.
2. **Kickoff prompt.** The single prompt that started the build in Claude Code.
3. **Build log.** The significant instructions given during the build.

## 1. Planning session

I held this conversation in Polish. The entries below are English summaries of my messages, written by the assistant and checked by me, each with the outcome it led to. They are summaries, not transcripts.

| # | What I asked | Outcome |
|---|---|---|
| 1 | Shared the assignment and asked for help preparing one strong prompt for Claude Code. My priorities: current best practices (readability, reuse, scalability, DRY), security, a stack that shows library knowledge only where each library earns its place (TanStack and Tailwind as givens), and a considered design with one twist that is not overdone. Asked whether adding a `.claude` workflow folder was worthwhile or too much. Asked to discuss the plan first and to be told where I was wrong. | Go, because it is preferred and the API is small, kept to the standard library so I can explain all of it. Server-side decimal arithmetic as the reason the API exists. OpenAPI contract first. A paper tape as the design idea. A minimal `.claude` setup. |
| 2 | Proposed connecting a GitHub MCP server, breaking the work into GitHub issues, having Claude take them one by one, tests written from requirements before code, review on every pull request, regression tests, a command for testing a feature on a running instance, and modelling a full team (PM, designer, developer, reviewer, tester). Asked for honest criticism of what was excessive. | Kept: issues with acceptance criteria, tests first, one pull request per issue. Dropped: the MCP server (the `gh` CLI does the same with no setup) and the five role personas (described as a pipeline instead). Review runs in a separate context and I make the merge decision. |
| 3 | Accepted the extra time the process costs. Said deployment can wait and local testing is enough for now. Asked whether to let Claude design the UI on its own or prepare a design first, and asked that the prompt make Claude design the `.claude` workflow before writing product code. | Design prepared up front and handed over as a specification. Two subagents, each justified by context isolation: one writes tests without seeing the implementation, one reviews without seeing the implementation conversation. Phased prompt with stop points. |
| 4 | Asked for the design. | Desktop, mobile and state mockups of the tape calculator. |
| 5 | Asked for full keyboard support: digits, operators, Backspace to delete one digit, Escape to clear, arrow keys to browse earlier results. Suggested Postgres in Docker, then questioned why this app needs an API and a database at all. Asked for a round logo. | Keyboard map added. No database: the task does not ask for one and the service is stateless; the tape is kept in the browser. Round logo. |
| 6 | Found the keyboard legend unreadable and partly obvious. Proposed hiding it behind a button to keep the screen minimal. | Legend hidden by default behind a "Keyboard shortcuts" button. |
| 7 | Asked to remove a redundant `?` shortcut and to list every key separately. | Twelve-entry legend. |
| 8 | Found the empty-tape message too wordy. | Blank paper, no text. |
| 9 | Reported that the tape did not scroll and that long results changed the display size and shifted the keypad. Asked for one fixed size. | Scrolling tape. Fixed display height and font size. |
| 10 | Asked to move "Clear tape" below the tape, level with and styled like the shortcuts button, and to remove a hint text. | Done. |
| 11 | Rejected the trash-can icon for "Clear tape". | Scissors: the tape is cut, not deleted. |
| 12 | Questioned the permanent "API connected" indicator, and stressed that global error handling on the backend and a clean toast on the frontend matter. | Indicator removed. Errors caused by the input show inline; unexpected failures show a toast with retry. One error format on the server, one mapping on the client. |
| 13 | Asked to remove the "Tape" label. | Done. |
| 14 | Asked for the shortcuts to open as a popup so they do not shift the layout, for a design handoff and the final prompt, and whether responsive behavior was covered. | Popover. Design specification with explicit responsive rules. Kickoff prompt. |
| 15 | Asked for a short repository description and a minimal, human-readable README. | The first version of `README.md`. |
| 16 | Asked that the prompt be self-contained, that Claude keep the prompt record itself, and that these summaries be included for the evaluators. | This file. |

## 2. Kickoff prompt

The full prompt is in [docs/prompts/kickoff-prompt.md](docs/prompts/kickoff-prompt.md). It was given to Claude Code together with the design in [docs/design/](docs/design/), and adjusted once before the first commit. Later changes of direction are in the build log.

## 3. Build log

Significant instructions given during the build, newest last.

| Date | Phase or issue | Instruction | Result |
|---|---|---|---|
| 2026-11-28 | Phase 0 | Questioned whether the Docker image and the `/verify` command are worth keeping if the app ends up deployed on Vercel. | Docker stays: it is the one optional deliverable the assignment names, and it lets an evaluator run everything with one command. The smoke test is one script shared by CI and `/verify`. The hosting choice is deferred and the HTTP handler is kept independent of it. |
| 2026-11-28 | Issue 1 | Added a rule: no comments in code. Questioned the amount of Go in the scaffold. | Comments removed; names carry the meaning. A 300-line test of the Makefile and CI configuration was dropped, since CI itself proves they work. |
| 2026-11-28 | Issue 2 | Preferred clearly separated endpoints over one generic endpoint, and asked whether the generic one was over-engineered. | One endpoint per operation, each with its own small schema and its own list of errors. Two error codes that existed only because of the generic shape were removed. |
| 2026-11-28 | Workflow | Asked whether keeping every convention in `CLAUDE.md` scales, and to split it properly. | Layer conventions moved to path-scoped files in `.claude/rules/`; `CLAUDE.md` keeps only what every task needs. |
| 2026-11-28 | Workflow | Rejected the review format: one long comment is unreadable. Asked for short inline comments, written the way a colleague would. | The reviewer comments on the lines concerned, in a sentence or two; replies go in the threads. |
| 2026-11-28 | Issues 5 to 7 | Asked that every error case be handled separately, and that no bare text sit in React components: all copy goes through `t()` translations. | The error mapping is exhaustive with one entry and message per case. Copy lives in translation resources with typed keys, enforced by a lint rule. |
| 2026-11-28 | Workflow | Asked for the review to run in rounds: review, fix, resolve the threads, review again, until it comes back clean, and only then hand over for the final human review. | `/implement` repeats review and fixes until nothing is left, with a stop when the rounds do not converge. |
| 2026-11-28 | Issue 5 | Rejected the first frontend file layout as not scalable. Asked for the structure I use on larger frontends (`api`, `components/ui`, `features/<name>` with its own components and hooks, `hooks`, `providers`, `i18n`, `styles`), and for the layout rules to be written down so later work follows them. | The frontend was moved to that structure with an `@/` import alias. The structure and its placement rules are now in `.claude/rules/frontend.md`, with a matching section for the backend. |
| 2026-11-28 | Issue 6 | After trying the calculator: drop the Retry button from the toast, show only the error, and give it an error look (red background, white text). | The toast is a plain error message in the design's error color, hides by itself after 6 seconds, and the input is kept so `=` repeats the request. `DESIGN.md` updated. |
| 2026-11-29 | Issue 7 | After seeing the tape animate: remove the tape animations, make it instant, and remove the code that came with them. | The animation library was uninstalled and the tape, "Clear tape" and the sheet update at once. `DESIGN.md`, the rules and the issue were updated. |
| 2026-11-29 | Issue 21 | Asked to put the app on Vercel as well, if it was little work. | It was less than planned: Vercel runs a Go server, so the existing binary is deployed from one configuration file, with no code written for the host. A function written for it first was removed. |
