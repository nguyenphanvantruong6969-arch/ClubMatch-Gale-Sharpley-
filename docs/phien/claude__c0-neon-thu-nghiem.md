# Branch handoff: claude/c0-neon-thu-nghiem

## Feature / goal
C0 (web) of Option C (Neon + Neon Auth + Vercel + Brevo + PostHog; Truong approved 12/12/2026, plan in the
"ClubMatch web: proposed stack check and build plan" Claude Doc, section 6). Go/no-go test: do the 9 Supabase
migrations and the RLS matrix work on a Neon-style Postgres? Branched from `claude/w4-thu-thach` (PR #52 not merged yet).

## Plan
- [x] Neon stub (test only), app base for Neon (`app.uid()`, `service_role`), SQL converter (3 replacements).
- [x] `W2_DB_KIEU=neon` switch in `tests/test_w2_rls.py`; storage tests marked `CAN_KHO` (skipped in Neon mode).
- [x] CI: extra Neon step in job `rls`. Result memo `docs/ke_hoach/web/C0_KET_QUA_THU_NEON.md`.
- [ ] Truong creates a free Neon project (Singapore if offered); check the 4 open points in the memo, section 4.

## Current state
- Done: Neon mode 996 passed / 30 skipped (all storage, item C4); Supabase mode 1025 passed / 1 skipped.
- Tests: `tests/test_c0_neon.py`, then the 7 RLS files with and without `W2_DB_KIEU=neon`. kiem_nhanh 7/7.
- Open: nothing on real Neon yet.

## Decisions and gotchas
- Migrations NOT edited in C0; conversion is text-level and also applies to test SQL (Pg.psql). C1 makes it real.
- `app.uid()` is the only place that calls the auth provider (portability if the project goes commercial).
- Neon has no `anon`/`service_role`; `service_role` is created by the app base and needs default privileges.

## Next steps
1. Truong reviews the draft PR. 2. Real Neon checks. 3. C1: apply the conversion to the migrations for real.

## Files touched
- scripts/neon/chuyen_doi.py, web/neon/00_nen_neon.sql, web/neon/tests/stub_neon.sql: C0 core
- tests/test_w2_rls.py, tests/test_w4_l3.py, tests/test_c0_neon.py, .github/workflows/web.yml: tests and CI
- docs/ke_hoach/web/C0_KET_QUA_THU_NEON.md, CHANGELOG.md, docs/ke_hoach/TIEN_DO.md, docs/ke_hoach/CLAUDE_CHI_TIET.md

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-12 | Opus | C0 built and tested locally | no real Neon project yet |
