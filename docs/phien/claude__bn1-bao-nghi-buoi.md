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
- PR #164 open, not merged. 5767e1b was green (43/43), no conflict, UI PASS; the merge call was denied by the auto mode permission check.
- At 11:49 UTC another Claude session pushed b438b75 to this branch (merge of main with PR #167, DR1). This session did not write it.
- CI was running again on b438b75; this handoff commit restarts it.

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
1. Do not try the merge by another way. When CI is green with no conflict, leave PR #164 for Truong to merge.
2. After the merge: unsubscribe; send the planner `session_01YVAyu1AmD89Q9Yvudj5vYp` one line.
3. Needs Truong: merge PR #164; run the BN1 migration on the main Neon branch, after the XT1, TH1 and DR1 ones.
4. Open offer to Truong: shorten BN1 copy (would change screens, so a new UI audit).

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-24 | Opus | Protocol and handoff | Coder session started from this plan |
| 2026-12-24 | Sonnet | Lots 1 and 2 | diem_danh and diem_danh_ho redefined only to return buoi_da_nghi; reopening a past date sends no message |
| 2026-12-24 | Sonnet | PR #164, UI audit round 1 fixed and passed, main merged | waiting on CI |
| 2026-12-24 | Sonnet | Merge denied by permission check; branch head moved by another session | left for Truong |
