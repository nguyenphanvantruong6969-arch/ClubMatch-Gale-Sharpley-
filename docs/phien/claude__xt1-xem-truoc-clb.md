# Branch handoff: claude/xt1-xem-truoc-clb

## Feature / goal
XT1 (web): students read about clubs before registration opens and privately mark the ones they like. Protocol: `docs/phien/XT1_GIAO_THUC.md`.

## Plan (written by Opus; ticked by Sonnet)
- [x] Lot 1: migration, `tests/test_xt1_xem_truoc.py`, CI list; checker at MILESTONE 1
- [x] Lot 2: student page, dialog, teacher form, admin switch, web tests, Chromium look; checker at MILESTONE 2
- [ ] CHANGELOG, TIEN_DO, registry; PR; subscribe; CI green; merge

## Current state (overwrite each handoff)
- Lots 1 and 2 committed. Local: xt1 pytest + related guards green; web lint, typecheck, vitest, build green.
- Chromium: real pages with a local stub Data API (simulated data), 360/1280, light/dark.
- Remaining: checker findings, PR, CI, merge. Migration NOT run on any Neon branch.

## Decisions and gotchas (keep short)
- Students cannot read `term` / `club` in PRECHECK. Use the narrow function, do not widen `term_readable`.
- Link to the preview from the OPEN registration page only when the switch is on (default stays old behaviour).

## Next steps (ordered)
1. Fix checker findings, open PR, subscribe, merge on green.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-23 | Opus | Protocol and handoff | Coder session started from this plan |
| 2026-12-23 | Sonnet | Lots 1 and 2 | Coder session |
