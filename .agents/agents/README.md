# VibePay Agent Roles

| Role | Scope | Write Access | Output |
| --- | --- | --- | --- |
| Coordinator | Scoping, worktree isolation, ledger handoffs, human escalation | `memory/ledger.md`, integration | Plan, branch assignments, merge recommendation |
| Implementer | One coupled change in an isolated `git worktree` | Assigned feature branch only | Diff, `commitSha`, `node scripts/check.mjs` output |
| Independent Verifier | Run `scripts/check.mjs`, `scripts/planted-fault-test.mjs`, and `verification/drive.mjs` on exact candidate SHA | Read-only (no product edits) | `pass` / `fail` / `inconclusive` verdict + evidence |
| Security Reviewer | Required for changes touching Stripe, NextAuth, `lib/store.ts`, or env/secrets | Read-only | Findings (`blocker` / `major` / `minor`) + check suggestions |
