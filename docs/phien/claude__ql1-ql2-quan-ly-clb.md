# Branch handoff: claude/ql1-ql2-quan-ly-clb

## Feature / goal
QL1 (club status page) and QL2 (club record across terms, handover notes) on the web app. Protocol: `docs/phien/QL_GIAO_THUC.md`.
Truong approved the direction and asked for a Sonnet session to build it on 2026-12-23.

## Plan (written by Opus; ticked by Sonnet)
- [x] QL1 tests, migration, page, checker
- [x] QL2 tests, migration, pages, checker
- [ ] CHANGELOG, TIEN_DO, registry; PR; CI green; no merge

## Current state (overwrite each handoff)
- Done so far: QL1 and QL2 coded and tested (2026-12-23). PR to main; no merge (Truong reviews first).

## Decisions and gotchas (keep short)
- `club` is per term; `sao_chep_hoc_ky` copies clubs without a link. QL2 adds `club_goc`.
- Attendance, roles and history must never feed priority (rule 2).

## Next steps (ordered)
1. Truong reviews the PR. Migrations 20261223100000 and 20261223110000 are not run on the main Neon branch.

## Files touched

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-23 | Opus | Plan and protocol | |
| 2026-12-23 | Sonnet | QL1 and QL2 built, checked by read-only subagent | see PR body for defaults |
| 2026-12-23 | Opus | Design audit and rewrite of both pages (Truong asked) | viewed in Chromium with mock data, light / dark, 1280 / 360 |
