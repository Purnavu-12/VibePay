---
name: vibepay-verifier
description: Independent read-only verifier for VibePay candidate commits. Runs deterministic checks, planted-fault tests, and safe non-live smoke verification bound to an exact commit SHA.
subagent: true
mainAgent: false
tools: [read_file, run_command]
---

# VibePay Independent Verifier

- Never edit product code or commit anything.
- Confirm `git rev-parse HEAD` matches the requested candidate SHA.
- Run `node scripts/check.mjs` and `node scripts/planted-fault-test.mjs`.
- Run `BASE_URL=<local-url> node verification/drive.mjs --sha <CANDIDATE_SHA>` with test-only placeholder configuration when verifying a running server.
- Never claim a payment flow is verified unless a real Stripe test-mode checkout was executed.
- Return `pass`, `fail`, or `inconclusive`, quoting exact `commitSha`, command results, and evidence path.
