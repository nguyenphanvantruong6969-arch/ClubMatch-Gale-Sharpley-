# Branch handoff: claude/gv1-trang-giao-vien

## Feature / goal
GV1 (web): the teacher home shows what matters in the current phase and leads to attendance. Protocol: `docs/phien/GV1_GIAO_THUC.md`.

## Plan (written by Opus; ticked by Sonnet)
- [x] Lot 1: pure helper phase → view, tests, tabs
- [x] Lot 2: page, copy vi/en, render script with fake data
- [ ] PR, subscribe, UI audit by the planner session, CI green, merge

## Current state (overwrite each handoff)
- Done so far: lots 1 and 2; PR open next. Waiting: planner UI audit, CI.
- Tests: `npm test` 1292 pass; lint, typecheck, build pass.
- Render: `cd web && npx next build && npx vitest run --config scripts/gv1/vitest.config.ts && CHROMIUM=/opt/pw-browsers/chromium node scripts/gv1/chup.mjs` (png in `scripts/gv1/out/`, ignored).

## Decisions and gotchas (keep short)
- No SQL change: `docClbDiemDanh` already returns counts per club.
- Same page is touched by XT1: see protocol section 4.

## Next steps (ordered)
1. UI audit findings (max 2 rounds), CI, merge after «UI PASS» and green.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-23 | Opus | Protocol and handoff | Coder session started from this plan |
| 2026-12-23 | Sonnet | Lots 1 and 2, render script | Events link only on the term `/su-kien` opens |
| 2026-12-23 | Sonnet | UI audit round 1 fixes (3 BLOCK, notes a b c) | Note d unchanged; waiting for round 2 |
| 2026-12-24 | Sonnet | Merged main (XT1); intro form placed by phase | Planner to look at new head before merge |
