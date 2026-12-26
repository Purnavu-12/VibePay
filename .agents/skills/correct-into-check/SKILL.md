---
name: correct-into-check
description: >-
  Turn a recurring VibePay agent mistake or review finding into a deterministic
  check in scripts/check.mjs and a planted-fault regression test.
---

# Correct Into Check

1. Identify root cause (missing boundary, unsafe Stripe/auth pattern, stale example).
2. Prefer structural fix or failing rule in `scripts/check.mjs` with an actionable error message.
3. Add a negative test case in `scripts/planted-fault-test.mjs`.
4. Confirm both `node scripts/check.mjs` and `node scripts/planted-fault-test.mjs` pass.
