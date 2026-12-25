# Branch handoff: claude/bn1-bao-nghi-buoi

## Feature / goal
BN1 (web): a teacher cancels a session or changes its room in one step; the club is told and every page follows. Protocol:
`docs/phien/BN1_GIAO_THUC.md`.

## Plan (written by Opus; ticked by Sonnet)
- [x] Lot 1: migration, `tests/test_bn1_nghi_buoi.py`, CI list; checker (no BLOCK)
- [x] Lot 2: attendance page block, student home, teacher home, .ics, copy vi/en, web tests, render script
- [x] PR #164, subscribed, UI audit PASS (planner, head d953625)
- [x] CI green (43/43) and merged

## Current state (overwrite each handoff)
- BN1 is finished: PR #164 merged into main on 2026-12-24 14:19 UTC (merge commit 4228e36c, head 7d003dd). Planner told.
- This branch is merged; commits after the merge (this handoff) are not in main.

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
1. No code work left.
2. Needs Truong: run `20261226120000_bn1_nghi_buoi.sql` on the main Neon branch, after the XT1, TH1 and DR1 ones.
3. Open offer to Truong: shorten BN1 copy (a new branch and a new UI audit).

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-24 | Opus | Protocol and handoff | Coder session started from this plan |
| 2026-12-24 | Sonnet | Lots 1 and 2 | diem_danh and diem_danh_ho redefined only to return buoi_da_nghi; reopening a past date sends no message |
| 2026-12-24 | Sonnet | PR #164, UI audit round 1 fixed and passed, main merged | waiting on CI |
| 2026-12-24 | Sonnet | Merge denied by permission check; branch head moved by another session | left for Truong |
| 2026-12-25 | Sonnet | Confirmed merge of PR #164 | item closed |
