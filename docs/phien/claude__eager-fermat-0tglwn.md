# Branch handoff: claude/eager-fermat-0tglwn

## Feature / goal
Truong agreed (2026-12-23) to stop adding features and rehearse one full term on the web with fake data, on a Neon TEST branch,
fixing what breaks. Item codes: DT1, DT2, ... (one per bug found).

## Plan
- [x] Apply CT2 + QL1 to QL6 (7 migrations) on the main Neon branch (Truong said yes)
- [x] Scene 1: accounts, school application, approval
- [x] Scene 2: data agreement, 48 students by CSV, personal codes (PDF), staff by invite code
- [x] Scene 3a: term, 2 days, 6 clubs created
- [x] Scene 3b: assign teachers, approve Robotics, teacher setup form, quiz for Robotics
- [x] Scene 4: open the portal, 48 students log in with codes on /vao and submit
- [ ] Scene 5: close, demand review (CT2), trial runs, publish
- [ ] Scene 6: results, appeals, waitlist, round 2, attendance, QL1 to QL6 pages, archive, copy the term
- [ ] Report to Truong

## Current state (2026-12-23, about 15:40 UTC)
- Done: DT1 (school admin could not create a term) and DT2 (staff had no name) fixed with tests.
- Checks run: vitest 1280 passed, lint, typecheck; RLS files listed in web.yml before this branch: 2307 passed with the DT2
  migration present; DT2's own file: 8 passed. `next build` not run locally.
- Rehearsal: phase OPEN, 48 of 48 students logged in by code (8 at a time) and 48 of 48 submitted. 35 quizzes taken. Trial run OK (phase
  DEMAND_REVIEW). Next: choose the run, publish, scene 6.
- DT5 fixed: after submitting, the "Việc cần làm" block still said "not submitted" (router.refresh added).
- Full local RLS matrix with DT2 and DT3: 2320 passed.
- DT7 fixed: the engine normalises day labels, the web looked them up by the original label, so every natural label failed.
- DT6 NOT fixed: the student quiz list shows only the closing hour (`s/[org]/thu-thach/page.tsx`, gioVn), not the date.
- Seen, not fixed: quiz option ids sent to the browser are the teacher's original order.
- Local engine needs `python3 web/scripts/dong_goi_dong_co.py` first (git-ignored output).
- DT4 NOT fixed: PRECHECK to OPEN passes although the Robotics quiz is short of questions (needs 3 easy, has 0; the 3 saved ones are
  "Vừa"). `kiem_tra_chuyen` only checks setup_answers. Check what a student sees, then gate it in SQL.
- Medals are only for LIMITED and SELECTIVE clubs; giving one to a FREE club returns `khong_du_quyen` (correct behaviour).
- DT3 found and fixed: on Neon, `auth.uid()` returns null on the first call of every new database connection, and a statement that
  merely mentions it reads empty claims too. `app.uid()` now reads `request.jwt.claims` only. Never put `auth.*` back in its body.
  Measured on the test branch right after a compute restart: all first calls failed before, 25 of 25 correct after.
- DT2 and DT3 migrations are on the test branch only.

## Decisions and gotchas
- Truong first asked why, then allowed suspending the TEST branch compute (ep-soft-mouse-bi7l79ly). That covers nothing on main.
- Neon: project ClubMatch; test branch `thu-migration-ct2-ql1-ql6` (br-gentle-hall-bi9rvg81), with its own Neon Auth and Data API.
  Backup of main before the 7 migrations: `backup-before-2026-12-23-migrations`.
- `*.neon.tech` was reachable over HTTPS from this container (it was blocked in earlier sessions); port 5432 was closed.
- Local stack: `next dev` on 3001, the Python functions on 3002, a small proxy on 3000 joining them. Needs the env names in
  `web/.env.example` plus `MA_DANG_NHAP_PEPPER` (32+ characters), NODE_USE_ENV_PROXY=1, NODE_EXTRA_CA_CERTS.
- Scripts, codes PDF and env file are in the session scratchpad `dt/` (not in git, lost with the container). The Postgres role
  `dien_tap` exists only on the test branch; if the env file is lost, make a new role and `grant service_role` to it.
- The fake accounts `dientap.{pa,ad,gv1,gv2,cn}@clubmatch.invalid` have random passwords kept in the same place.
- School application needs a verified email: set `emailVerified` on the fake accounts by SQL.
- Phase gates need 5 days (OPEN), 48 h (DEMAND_REVIEW), 3 days (APPEAL): move `term.phase_changed_at` back on the test branch.
- After a server action, wait for `?ok=` / `?loi=` in the URL before reading the page.
- `next dev` writes `web/AGENTS.md`: delete it, do not commit it.

## Next steps
1. Drive the PR for DT1 to DT3.
2. Continue at scene 3b.
3. Look into: the cookie bar covers the sticky "Tiếp tục" button on a 360 px phone until a choice is made; middle dots (U+00B7) still in UI text (/super, member list, code sheets), which Truong banned; the CSV import page
   says the email column is required although personal codes are meant for students without email.
4. Ask Truong before applying DT2 and DT3 on the main Neon branch.

## Files touched
- web/src/lib/db/rest.ts: `insertKhongDoc` (no row returned)
- web/src/app/[locale]/a/[org]/hoc-ky/actions.ts: term creation uses it
- web/neon/migrations/20261225100000_dt2_ho_so_ten.sql: profile on joining, plus backfill
- web/tests/rest.test.ts, tests/test_dt2_ho_so_ten.py, .github/workflows/web.yml: tests
- CHANGELOG.md, docs/ke_hoach/TIEN_DO.md

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-23 | Opus | DT3 reproduced and fixed | see Current state |
| 2026-12-23 | Opus | 7 migrations on main Neon; rehearsal scenes 1 to 3a; DT1, DT2 | rehearsal unfinished |
