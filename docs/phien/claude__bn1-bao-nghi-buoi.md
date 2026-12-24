# Branch handoff: claude/bn1-bao-nghi-buoi

## Feature / goal
BN1 (web): a teacher cancels a session or changes its room in one step; the club is told and every page follows. Protocol:
`docs/phien/BN1_GIAO_THUC.md`.

## Plan (written by Opus; ticked by Sonnet)
- [x] Lot 1: migration, `tests/test_bn1_nghi_buoi.py`, CI list; checker (no BLOCK)
- [x] Lot 2: attendance page block, student home, teacher home, .ics, copy vi/en, web tests, render script
- [x] PR #164, subscribed, UI audit PASS (planner, head d953625)
- [ ] CI green on the current head, then merge

## Current state (overwrite each handoff)
- PR #164 open. Last code head 2e157fa (main with UX1 merged in, CHANGELOG conflict resolved), mergeable.
- Checks: web 1375 tests, BN1 SQL 80, lint, typecheck, build, kiem_nhanh 7/7 pass locally; full local RLS passed (2510) before the merge.
- CI on 2e157fa: all finished jobs green; RLS matrix, web and CodeQL jobs were still queued. A docs-only commit (this file) restarts CI.

## Decisions and gotchas (keep short)
- Change and club message are one transaction; pressing twice sends once.
- `lich_cua_toi` gets `nghi`; `nhat_ky_buoi` gets `nghi`, `so_nhan`, `lich`; `diem_danh(_ho)` only return `buoi_da_nghi`.
- A date with no session (schedule exists, no plan) shows no form and the server action refuses it.
- A past cancelled date can be reopened without a message. A room change is allowed after attendance is recorded.
- UI PASS covers later commits that do not change screens.

## Files touched
`web/neon/migrations/20261226120000_bn1_nghi_buoi.sql`, `web/src/{components,lib,app}/`, `web/messages/{vi,en}.json`, `web/scripts/bn1/`,
`tests/test_bn1_nghi_buoi.py`, `web/tests/bn1_nghi_buoi.test.ts`, `.github/workflows/web.yml`, CHANGELOG, TIEN_DO, registry.

## Next steps (ordered)
1. On CI green with no conflict: merge PR #164. If the permission check blocks the merge, leave it for Truong.
2. Unsubscribe; send the planner `session_01YVAyu1AmD89Q9Yvudj5vYp` one line with the result.
3. Needs Truong: run the migration on the main Neon branch, after the XT1 and TH1 ones.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-24 | Opus | Protocol and handoff | Coder session started from this plan |
| 2026-12-24 | Sonnet | Lots 1 and 2 | diem_danh and diem_danh_ho redefined only to return buoi_da_nghi; reopening a past date sends no message |
| 2026-12-24 | Sonnet | PR #164, UI audit round 1 fixed and passed, main merged | waiting on CI |
