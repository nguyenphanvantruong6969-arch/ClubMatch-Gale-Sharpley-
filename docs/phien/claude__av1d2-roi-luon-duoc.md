# Branch handoff: claude/av1d2-roi-luon-duoc

## Feature / goal
AV1 (ASVS 7.4.2) follow-up to PR #216. Migration `20261229120000_av1_dong_phien_khi_roi.sql` had no exception handler, so an error while deleting from `neon_auth.session` at commit rolled back the leave itself. Now the delete is wrapped and an error becomes a WARNING. Truong approved the fix and running the migration on Neon main after merge (Dec 26).

## Current state
- Done: migration edited in place (not yet run on Neon main), test `test_xoa_phien_hong_van_roi_truong_duoc` added. Old file fails the new test, fixed file passes 8/8 locally (Postgres 16).
- Next: CI green, merge, Neon test branch trial, then run on Neon main.

## Decisions and gotchas
- Edited the original file instead of a new migration because it never ran on Neon main (checked Dec 26).
- Warning carries only SQLSTATE and message, no user id.

## Files touched
- web/neon/migrations/20261229120000_av1_dong_phien_khi_roi.sql: wrap delete in begin/exception
- tests/test_av1_dong_phien.py: forced-failure case
- CHANGELOG.md, docs/ke_hoach/TIEN_DO.md: notes

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-26 | Claude | fix + test | CI watch task |
