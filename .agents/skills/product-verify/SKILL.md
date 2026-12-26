---
name: product-verify
description: >-
  Run VibePay deterministic checks and safe non-live smoke verification against
  an exact candidate commit SHA and emit pass/fail/inconclusive evidence.
---

# VibePay Product Verify

1. Confirm `git rev-parse HEAD` matches the candidate commit SHA.
2. Run `node scripts/check.mjs`.
3. Run `node scripts/planted-fault-test.mjs`.
4. Run `node verification/drive.mjs --sha <HEAD_SHA>` (safe mode: validates repo boundaries and optional running local server if `BASE_URL` is provided; never charges real cards or uses live Stripe keys).
5. Report `pass`, `fail`, or `inconclusive` tied to the exact commit SHA and evidence path.
