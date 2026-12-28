# Branch handoff: claude/sweet-keller-nb0vdm

## Feature / goal
Optimise the ClubMatch web database and prepare load testing, following the research of PR #284 (QM1, QM2). Items: QM4 (permission checks once per statement), QM1-a/c, load rehearsal, Locust stress test.

## Plan
- [x] QM4: 11 large tables (PR #285 merged; QM2 and QM4 migrations run on main Neon)
- [x] QM1-c cache cleanups (PR #286 merged)
- [x] QM1-a seat counter load scenario (PR #287 merged)
- [x] Registration rehearsal results (PR #288 merged)
- [ ] Locust stress scenario (PR #290 open)
- [ ] QM1-e real load test (blocked: needs Vercel permission)

## Current state (2026-12-28)
- Done: everything above except the two unticked items.
- In progress: PR #290 CI running. Truong has NOT approved merging it (the "yes" in a mid-turn question was ambiguous and was asked back).
- Safety-net check-in scheduled for PR #290 (trig_01RHyJgwuwCUJFDaVCXn8ERn). PR activity subscribed.
- Neon: backup branch backup-before-2026-12-28-qm2-qm4, test branch thu-migration-2026-12-28-qm2-qm4. Do not delete branches without Truong.
- Not measured: speed on real Neon; where the bottleneck is under Locust (page rendering is only a guess).

## Decisions and gotchas
- Truong wants to be called "em"; assistant refers to itself as "mình". Reply in Vietnamese.
- Merge each PR only when Truong says so for that PR.
- Load tests run against local servers only (Vercel forbids unauthorised load testing).
- QM1-d (server cache of seat counts) skipped: database uses about 0.11 core for 800 students.
- membership, profile, consent policies left unchanged on purpose.
- chay.sh needs Docker (start dockerd) and local Postgres; `KICH_BAN=do_bo_dem|do_locust`.

## Next steps
1. Fix CI on PR #290 if red; merge only after Truong's message.
2. Ask Truong about: Vercel permission for QM1-e, scale target, periodic data backup (Neon Free keeps 6 hours), pg_stat_statements.

## Files touched
- web/neon/migrations/20261231140000_qm4_rls_mot_lan.sql, tests/test_qm4_rls_tuong_duong.py: QM4
- web/src/lib/auth/{phien,session}.ts, web/src/lib/hoc_ky/{du_lieu,phieu_dang_ky}.ts, web/next.config.ts: QM1-c
- web/scripts/tai/{do_bo_dem.mjs,do_locust.mjs,locustfile.py,requirements-locust.txt,chay.sh}: load tests
- docs/ke_hoach/web/{QM1_MO_RONG,QM2_TOI_UU_CSDL}.md, docs/ke_hoach/TIEN_DO.md, CHANGELOG.md

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-28 | Sonnet | QM4, QM1-a/c, rehearsal, Locust; PRs #285 to #288 merged | #290 open |
