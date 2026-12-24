# Branch handoff: claude/bn1-bao-nghi-buoi

## Feature / goal
BN1 (web): a teacher cancels a session or changes its room in one step; the club is told and every page follows. Protocol:
`docs/phien/BN1_GIAO_THUC.md`.

## Plan (written by Opus; ticked by Sonnet)
- [ ] Lot 1: migration, `tests/test_bn1_nghi_buoi.py`, CI list; checker
- [ ] Lot 2: attendance page block, student home, teacher home, .ics, copy vi/en, web tests, render script
- [ ] PR, subscribe, UI audit by the planner session, CI green, merge

## Current state (overwrite each handoff)
- Done so far: plan only, no product code.
- Tests: none run yet.

## Decisions and gotchas (keep short)
- Change and club message are one transaction; pressing twice sends once.
- Extend `lich_cua_toi` instead of adding a call to the student home.

## Next steps (ordered)
1. Lot 1, tests first.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-24 | Opus | Protocol and handoff | Coder session started from this plan |
