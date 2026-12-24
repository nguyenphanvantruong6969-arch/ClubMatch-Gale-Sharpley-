# Branch handoff: claude/th1-trang-hoc-sinh

## Feature / goal
TH1 (web): after results are published the student home shows their club, next session and room. Protocol: `docs/phien/TH1_GIAO_THUC.md`.

## Plan (written by Opus; ticked by Sonnet)
- [ ] Lot 1: migration `buoi_toi_cua_toi`, `tests/test_th1_buoi_toi.py`, CI list; checker
- [ ] Lot 2: next-date helper, page, tab label, teacher hint, copy vi/en, web tests, render script
- [ ] PR, subscribe, UI audit by the planner session, CI green, merge

## Current state (overwrite each handoff)
- Done so far: plan only, no product code.
- Tests: none run yet.

## Decisions and gotchas (keep short)
- Students cannot read `club_session_log`; the new function returns the room only, never the notes.
- Show the seat held now, not only the published one.

## Next steps (ordered)
1. Lot 1, tests first.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-24 | Opus | Protocol and handoff | Coder session started from this plan |
