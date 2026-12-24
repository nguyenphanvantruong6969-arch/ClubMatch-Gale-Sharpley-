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
- [x] Scene 5: close, demand review (CT2), trial runs, publish
- [x] Scene 6: results, appeals, waitlist, round 2, attendance, QL1 to QL6 pages, archive, copy the term
- [x] Report to Truong (2026-12-24)

## Current state (2026-12-24, about 00:15 UTC)
- One full term rehearsed on the test branch: 48/48 logins and submissions, 35/35 quizzes, 96/96 placed, 40/40 pages opened after
  publishing; appeal, seat return, next offer, attendance, QL1 to QL6, archive and term copy OK (mostly through the API). Round 2,
  parents and the week 3 survey were not exercised beyond opening their pages.
- PR 160 holds DT1, DT2, DT3, DT5, DT7. CI was fully green on d647b5eb; this handoff commit restarts it. The PR title and body do not
  mention DT7 yet.
- The merge call was blocked twice by the auto mode check. PR 160 is NOT merged. Do not work around the block.
- DT2 and DT3 migrations are on the Neon test branch only. Truong has not answered about the main branch.
- Tests: full RLS matrix 2320 passed with DT2 and DT3; full vitest ran locally before DT5 and in CI after DT7.
- Open bugs: DT4 (portal opens although a SELECTIVE quiz is short of questions; `kiem_tra_chuyen` checks only setup_answers; students get
  `ngan_hang_thieu`); DT6 (`s/[org]/thu-thach/page.tsx` shows the closing hour without the date).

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
- Never put `auth.*` in the body of `app.uid()`: on Neon a statement that mentions it breaks the first call of a new connection.
- Medals are only for LIMITED and SELECTIVE clubs. The local engine needs `python3 web/scripts/dong_goi_dong_co.py` first.
- After a server action, wait for `?ok=` / `?loi=` in the URL before reading the page.
- `next dev` writes `web/AGENTS.md`: delete it, do not commit it.

## Next steps
1. PR 160: CI on the new head, then the merge (needs Truong to allow it).
2. If Truong says yes: apply `20261225100000_dt2_ho_so_ten.sql`, then `20261225110000_dt3_uid_ket_noi_moi.sql` on the main Neon
   branch, back up first, then refresh the Data API and compare functions with the repo.
3. DT4 and DT6.
4. Small: teacher quiz result page logs FORMATTING_ERROR (`csv_co_loi` used without `so_loi`, probably needs `t.raw`); /lich overflows
   12 px at 360 px (visually-hidden labels inside the scrolling table); cookie bar covers "Tiếp tục" on phones.
5. Check: middle dots (U+00B7) in UI text; the CSV import page says email is required; quiz option ids sent to the browser are the
   teacher's original order.

## Files touched
- web/src/lib/db/rest.ts: `insertKhongDoc` (no row returned)
- web/src/app/[locale]/a/[org]/hoc-ky/actions.ts: term creation uses it
- web/neon/migrations/20261225100000_dt2_ho_so_ten.sql: profile on joining, plus backfill
- web/tests/rest.test.ts, tests/test_dt2_ho_so_ten.py, .github/workflows/web.yml: tests
- web/neon/migrations/20261225110000_dt3_uid_ket_noi_moi.sql, tests/test_dt3_uid_ket_noi_moi.py: DT3
- web/src/components/dang_ky/DangKyForm.tsx, web/tests/dang_ky.test.ts: DT5
- web/api/phan_bo/chay.py, web/src/lib/phan_bo/ket_qua.ts, tests/test_c1_phan_bo_dong_co.py, web/tests/phan_bo.test.ts: DT7
- CHANGELOG.md, docs/ke_hoach/TIEN_DO.md

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-23 | Opus | DT3 reproduced and fixed | see Current state |
| 2026-12-23 | Opus | 7 migrations on main Neon; rehearsal scenes 1 to 3a; DT1, DT2 | rehearsal unfinished |
| 2026-12-24 | Opus | scenes 3b to 6, DT3, DT5, DT7 | rehearsal finished, PR 160 not merged |
