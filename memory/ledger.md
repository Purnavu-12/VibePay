# VibePay Task Ledger

> **Branch Protection:** Checked via `gh api repos/Purnavu-12/VibePay/branches/main/protection` -> **404 (Branch not protected)**. Do not enable auto-merge.

| ID | Goal | Base SHA | Branch / Head SHA | Payment Behavior Changed? | Status |
| --- | --- | --- | --- | --- | --- |
| PR-1 | Add Antigravity setup, deterministic boundary/secret checks, planted-fault tests, CI workflow, and safe smoke driver | `14fd3b6` | `chore/antigravity-setup` (pending) | **No** | in_progress |

## Known Payment & Auth Risks (Out of Scope for PR-1 — Future Separate PRs)

1. `app/api/pay/route.ts`: stores `transactions` in memory (lost on restart), creates `PaymentIntent` at module load with `process.env.STRIPE_SECRET_KEY!`, lacks server-side project/price lookup, idempotency key, webhook signature verification, `Number.isFinite(amount)`/upper-bound checks, and auth/rate limiting.
2. `app/api/projects/route.ts`: calls `getServerSession()` without passing `authOptions` from `app/api/auth/[...nextauth]/route.ts`, so the custom `session` callback attaching `token.sub` as `session.user.id` may not execute.
3. `lib/store.ts`: persists projects to `data/projects.json` on local disk (now gitignored in PR-1; not safe for serverless/multi-instance production).
