# Branch handoff: claude/xt1-xem-truoc-clb

## Feature / goal
XT1 (web): students read about clubs before registration opens and privately mark the ones they like. Protocol: `docs/phien/XT1_GIAO_THUC.md`.

## Plan (written by Opus; ticked by Sonnet)
- [ ] Lot 1: migration, `tests/test_xt1_xem_truoc.py`, CI list; checker at MILESTONE 1
- [ ] Lot 2: student page, dialog, teacher form, admin switch, web tests, Chromium look; checker at MILESTONE 2
- [ ] CHANGELOG, TIEN_DO, registry; PR; subscribe; CI green; merge

## Current state (overwrite each handoff)
- Done so far: plan only, no product code.
- Tests: none run yet.

## Decisions and gotchas (keep short)
- Students cannot read `term` / `club` in PRECHECK. Use the narrow function, do not widen `term_readable`.

## Next steps (ordered)
1. Lot 1, tests first.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-23 | Opus | Protocol and handoff | Coder session started from this plan |
