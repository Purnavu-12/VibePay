# AGENT.md — VibePay Team Conventions

1. **Order of investment:** API/boundary design -> deterministic checks (`scripts/check.mjs`) -> runtime verification (`verification/drive.mjs`) -> concise prose.
2. **Stage 0 trust policy:** Human owns merges, external writes, deploys, and Stripe dashboard/key configuration. Max 2 concurrent implementation workers; 1 owner per coupled change.
3. **Stripe & Auth rule:** Any change to `app/api/pay/`, `app/api/projects/`, `app/api/auth/`, or `lib/store.ts` must be verified with test-mode keys or mocked Stripe responses only, and flagged for security review.
4. **Verdicts:** Always `pass`, `fail`, or `inconclusive`, tied to an exact `commitSha`. A new commit invalidates prior proof.
5. **Recurring corrections:** Add a failing deterministic check in `scripts/check.mjs` and a matching negative case in `scripts/planted-fault-test.mjs` rather than growing prose rules.
