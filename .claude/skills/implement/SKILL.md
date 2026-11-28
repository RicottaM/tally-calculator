---
name: implement
description: Implement a GitHub issue test-first and open a pull request for human review
argument-hint: <issue number>
disable-model-invocation: true
---

Implement issue #$ARGUMENTS. Follow these steps in order.

1. **Prepare.** Read `CLAUDE.md` and the issue (`gh issue view $ARGUMENTS`). Confirm the issues it depends on are closed. If a criterion is unclear or untestable, stop and ask. Update `main` (`git switch main && git pull`) and create a branch named `<type>/$ARGUMENTS-<short-slug>`, where type is a Conventional Commits type.
2. **Tests first.** Use the `test-author` subagent. Give it only: the issue number, the acceptance criteria copied verbatim, and the paths of the contract and `DESIGN.md` sections the issue names. Do not describe how you plan to implement anything. When it returns, run the tests and confirm they fail for the right reason (missing behavior, not a broken test setup). Commit them alone: `test: ... (#$ARGUMENTS)`.
3. **Implement** until the tests pass. Do not weaken or delete a test to make it pass; if a test contradicts the criteria, say so and ask. Add tests of your own for details the criteria do not cover.
4. **Check.** Run `make lint` and `make test`. Both must pass. For UI work, run the app and check the result against `DESIGN.md` in both themes, at desktop width and at 390 px and 320 px.
5. **Pull request.** Keep the description short: what changed and how it was tested, in a few plain lines. Push the branch and open a pull request with `gh pr create`, filling in `.github/pull_request_template.md` honestly, with `Closes #$ARGUMENTS`. If the user gave a significant instruction during this work, the build log row in `PROMPTS.md` is part of this pull request.
6. **Review.** Follow `.claude/skills/review/SKILL.md` for the new pull request.
7. **Fix findings.** Fix every finding in the same pull request, nits included. Leave one only when fixing it would be wrong, and say why in its thread. A finding that is a bug gets a failing regression test first. Answer each review comment in its own thread with one line: the commit that fixes it, or why it stays (`gh api repos/{owner}/{repo}/pulls/<n>/comments/<id>/replies`). Then resolve the thread. REST cannot do that; use GraphQL: read the thread ids from `reviewThreads` on the pull request, and call the `resolveReviewThread` mutation with each `threadId`. No summary comment.
8. **Repeat.** Run the review again on the new state and fix what it finds, until a review comes back with nothing to fix and CI is green. Tell each new review that earlier threads exist, so it does not repeat answered points. If the rounds stop converging (the same point comes back, or a third round still finds real problems), stop and say so instead of looping.
9. **Stop.** Report the pull request URL, what was done, the review outcome, and anything the user should look at closely. Do not merge.
