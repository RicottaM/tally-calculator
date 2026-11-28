---
name: verify
description: Smoke test a running instance of Tally (local container by default, or any base URL)
argument-hint: "[base URL]"
disable-model-invocation: true
---

Smoke test a running instance. Base URL: `$ARGUMENTS`, or the local Docker container if none was given.

1. With no base URL: `make docker-build`, then `make docker-run` in the background, and wait for the health endpoint to answer.
2. Run `make smoke` (pass `BASE_URL=<url>` when one was given). The script is the single definition of the smoke test; do not re-implement its checks by hand. It covers the served frontend, the health endpoint, one successful calculation per operation, and one request per error class.
3. Report each check as passed or failed, with the request and response for every failure. A failure is a finding to report, not something to fix here.
4. Stop the container you started.
