# Branch handoff: claude/nc1-ngay-nghi-chung

## Feature / goal
NC1 (web): the school admin enters a day off or a holiday once; every club is off and every page follows. Protocol: `docs/phien/NC1_GIAO_THUC.md`.

## Plan (written by Opus; ticked by Sonnet)
- [x] Lot 1: migration, `tests/test_nc1_ngay_nghi.py`, CI list; checker
- [x] Lot 2: lich page section, attendance page, copy vi/en, web tests, scenes
- [ ] PR, subscribe, UI audit by the planner session, CI green, merge

## Current state (overwrite each handoff)
- Done so far: lots 1 and 2; SQL checker: no BLOCK, 3 notes fixed. Scenes: `web/scripts/soi/nc1.render.ts`.
- Tests: nc1 Python 67, related Python 1037 (before the checker fixes), web suite green.
- Next: PR, planner UI audit, CI, merge only after «UI PASS» and green.

## Decisions and gotchas (keep short)
- Feed the school's days off into the BN1 fields; do not add a second source to each screen.
- Adding never sends. Sending is its own action, once per entry.

## Next steps (ordered)
1. Audit and CI.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Opus | Protocol and handoff | Coder session started from this plan |
| 2026-12-25 | Sonnet | Lots 1 and 2 | Migration not run on main Neon |
