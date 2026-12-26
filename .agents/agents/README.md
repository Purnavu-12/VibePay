# VibePay Agent Roles

Persistent specialist subagents are packaged as the workspace plugin [vibepay-team](../plugins/vibepay-team/plugin.json) (loaded when VibePay is opened as an Antigravity project/workspace):

| Role | Definition | Mode | Write Access |
| --- | --- | --- | --- |
| `vibepay-implementer` | [implementer.md](../plugins/vibepay-team/agents/implementer.md) | Persistent subagent (`subagent: true`) | Assigned worktree only |
| `vibepay-verifier` | [verifier.md](../plugins/vibepay-team/agents/verifier.md) | Persistent subagent (`subagent: true`) | Read-only (runs checks/driver) |
| `vibepay-security-reviewer` | [security-reviewer.md](../plugins/vibepay-team/agents/security-reviewer.md) | Persistent subagent (`subagent: true`) | Read-only |
| Coordinator / Lead | Main Antigravity conversation (no standalone daemon) | **Manual / session role** | Ledger, scoping, escalation |

> Note: Antigravity runs the Coordinator inside the main project conversation rather than as an auto-loaded background agent. Specialist roles above are defined as persistent plugin subagents and are invoked via `invoke_subagent` (or `define_subagent` as fallback if a session does not load workspace plugins).
