# Branch handoff: claude/kind-thompson-ur8vgu

## Feature / goal
Web user-flow review fixes, items LG1-LG10 (temporary codes). Truong 2026-12-30 (chat, Vietnamese): "start coding, do all of it".

## Plan
- [x] LG1 registration deadline (admin field, server enforcement, migration 20261231150000)
- [x] LG2 student links while OPEN; LG3 role switcher; LG4 result card after seat change
- [x] LG5 return to page after sign-in; LG6/LG7 admin five steps; LG8 remove "sign up"
- [x] LG9 code box hints for invite/parent codes; LG10 hide live "chosen" counts
- [ ] Browser checks, checker findings, PR, subscribe, CI green

## Current state (2026-12-30)
- Code complete. Web lint/typecheck pass; `npm test` 2421/2421 before the last copy edit (dangKy.chon.goiY).
- DB tests passed: test_lg1_han_dong, test_w3_l4, test_w3_rls, test_gl5_dong_thoi, test_gl9/qm4 rls equivalence.
- Running: CI browser scripts in background; read-only checker agent on the diff.

## Decisions and gotchas
- Deadline must be >= 120 h after opening (portal cannot close earlier). NULL deadline keeps old behaviour.
- kiem_tra_chuyen reuses variable `k` inside PRECHECK>OPEN, so the new rule tests t.phase/p_to.
- LG10 shows capacity only (reversible; NH3 had kept counts). LG9 only links, never auto-redirects.
- Do not run the migration on Neon main without Truong. Neon branch limit was hit earlier (GL5).
- PR: Truong's "do all of it" answered "implement and open a PR?". Do not merge; leave ready and report.

## Next steps
1. Read browser check results, fix failures; apply checker findings.
2. `python .claude/skills/soat-ma/scripts/kiem_nhanh.py --co-so origin/main --so-seed 20`.
3. Push, open PR (Before/After, "Defaults I chose", "Needs Truong"), subscribe_pr_activity.

## Files touched
See `git diff origin/main --stat`.

## Session log
| 2026-12-30 | Reviewed flows, implemented LG1-LG10, handoff at context limit. |
