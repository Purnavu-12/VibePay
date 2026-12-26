# AGENTS.md — VibePay

Next.js 16 App Router drop-in Stripe payment SDK, Markdown-to-PDF demo, and developer dashboard. **Stage 0 manual pilot:** no autonomous merge, no live Stripe keys in agent context or Git, no production deploy without explicit human approval.

## Key Commands

- Dev server: `npm run dev`
- Lint: `npm run lint`
- Type check: `npx tsc --noEmit`
- Build: `npm run build`
- Deterministic repo checks (boundaries, secret/live-key scan, typecheck, lint): `node scripts/check.mjs`
- Planted-fault self-test (proves checks reject live keys & bad imports): `node scripts/planted-fault-test.mjs`
- Safe local smoke driver (no live Stripe calls): `node verification/drive.mjs`

## Hard Boundaries

- **Never** commit or use `sk_live_`, `rk_live_`, real `whsec_`, or production OAuth secrets. Use Stripe test mode (`sk_test_` / `pk_test_`) and test data only.
- **Never** charge real cards, deploy, push directly to `main`, or enable auto-merge.
- Client code (`public/vibepay.js`, `app/page.tsx`, `app/dashboard/`, `app/providers.tsx`) must not import `stripe` server SDK or `@/lib/store` (Node `fs`). Enforced by `scripts/check.mjs`.
- Payment/auth changes require a Security Reviewer pass and an independent verifier verdict (`pass` / `fail` / `inconclusive`) tied to the exact candidate commit SHA.
- Never let multiple writers edit the same checkout; use isolated `git worktree` branches.

## Navigation

- Team workflow & guardrails: [AGENT.md](./AGENT.md)
- Role specs: [.agents/agents/README.md](./.agents/agents/README.md)
- Feature map: [verification/feature-map.md](./verification/feature-map.md)
- Task ledger & known risks: [memory/ledger.md](./memory/ledger.md)
