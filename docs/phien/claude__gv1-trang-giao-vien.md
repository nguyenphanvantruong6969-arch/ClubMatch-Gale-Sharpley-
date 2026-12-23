# Branch handoff: claude/gv1-trang-giao-vien

## Feature / goal
GV1 (web): the teacher home shows what matters in the current phase and leads to attendance. Protocol: `docs/phien/GV1_GIAO_THUC.md`.

## Plan (written by Opus; ticked by Sonnet)
- [ ] Lot 1: pure helper phase → view, tests, tabs
- [ ] Lot 2: page, copy vi/en, render script with fake data
- [ ] PR, subscribe, UI audit by the planner session, CI green, merge

## Current state (overwrite each handoff)
- Done so far: plan only, no product code.
- Tests: none run yet.

## Decisions and gotchas (keep short)
- No SQL change: `docClbDiemDanh` already returns counts per club.
- Same page is touched by XT1: see protocol section 4.

## Next steps (ordered)
1. Lot 1, tests first.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-23 | Opus | Protocol and handoff | Coder session started from this plan |
