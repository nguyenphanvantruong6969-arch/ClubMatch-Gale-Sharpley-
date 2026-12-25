# Branch handoff: claude/gl3-phan-quyen-cung-truong

## Feature / goal
GL go-live audit of the web app, items GL1–GL8. Plan + baseline numbers: `docs/ke_hoach/web/GL_KE_HOACH_GO_LIVE.md`.
Truong's choices (2026-12-25): that order; fix as found, one PR per part; first opening for one class / small group;
as fast as quality allows; Claude runs it alone. GL3 findings: `docs/ke_hoach/web/GL3_PHAN_QUYEN_DANG_NHAP.md`.
This branch holds GL3 (permissions) stacked on GL1 (branch `claude/funny-dirac-yawp7u`, PR #177).

## Plan
- [x] GL1 fix /notifications crash + plan (PR #177)
- [x] GL3 close public engine endpoint, same-school access tests, auth-config review (PR #180, stacked on #177)
- [ ] GL2 backup + restore drill  — BLOCKED on Truong: set GitHub secrets NEON_BACKUP_DATABASE_URL, BACKUP_PASSPHRASE
- [ ] GL4 main flow per role · GL5 allocation parity web vs kiosk · GL6 load · GL7 monitoring/rollback · GL8 UI

## Current state (overwrite each handoff)
- PR #177 (claude/funny-dirac-yawp7u): GL1. Had 2 CodeQL high alerts (ReDoS in laKhach regex in web/tests/gl1_xu_ly_su_kien.test.ts). FIXED: rewrote as a linear scan, pushed (head cfcbfd7). CI re-running.
- PR #180 (this branch): GL3, base = claude/funny-dirac-yawp7u. Merged the GL1 fix down (head e4d1e51). CI re-running.
- Both PRs subscribed. Scheduled self check-in ~04:36Z (trig_0131bWbhPHDRM1k9LYp1Ry9m) to merge on green: #177 first, then #180 (Truong allows merge-on-green).
- Local checks all green before each push: lint, typecheck, 1669 web tests, kiem_nhanh 7/7, GL3 python tests (test_gl3_cung_truong 9 passed, test_bm2 10 passed, test_gl3_cong_dong_co + test_w0 + test_c6 41 passed).
- GL3 result: no RLS / definer-function / server-action hole found. Remaining GL3 items are Neon Console config (Truong-only): Allow Localhost on (turn off), shared Google OAuth (own creds), shared SMTP (own SMTP), app name, email verification. Open sign-up is low risk: RLS blocks membership-less users (W2/BM2).

## Decisions and gotchas
- A server page must not render a component that attaches an event handler unless that file has "use client". `ui/Button` attaches onClick and is NOT a client component; `lopNut` in the same file must stay server-callable, so GL1 switched notifications to `NutGui` instead of adding "use client" to Button.
- `/api/engine/run` is now closed by default (404) unless env W0_DO_SPIKE=1. `test_handler_http_tra_ok_data_errors` sets that env.
- Fallback SITE_URL must be clubmatch-mauve.vercel.app (clubmatch.vercel.app is someone else's site).
- Neon main branch has 0 rows; probing done read-only or on test branch md4a-thu (test user cleaned up). Never DROP/DELETE on main without Truong.
- One push per batch: a push cancels the branch's running CI (~40 min python). Already spent extra pushes on the CodeQL fix — necessary.

## Next steps (ordered)
1. At check-in: re-read both PRs at head, if green merge #177 then #180; if red, read failing jobs, fix, push once.
2. GL2: wait for Truong to set the two backup secrets, then let sao-luu.yml run (or fire it), confirm one green backup + one restore drill, record in DIEN_TAP_KHOI_PHUC.md.
3. GL4 main flow per role on preview; GL5 parity; GL6 load (50 students/min on a Neon test branch); GL7; GL8.

## Files touched (this branch, beyond the GL1 merge)
- web/api/engine/run.py: close HTTP POST unless W0_DO_SPIKE=1
- web/src/i18n/config.ts, web/src/lib/thong_bao/{email,push}.ts: fallback site url
- tests/test_gl3_cung_truong.py, tests/test_gl3_cong_dong_co.py, web/tests/gl3_dia_chi.test.ts: new
- tests/test_w0_dong_co_web.py: set W0_DO_SPIKE in the handler test
- .github/workflows/web.yml: add test_gl3_cung_truong.py to the rls job
- docs/ke_hoach/web/{GL_KE_HOACH_GO_LIVE,GL3_PHAN_QUYEN_DANG_NHAP}.md, CHANGELOG.md, TIEN_DO.md

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Opus | Baseline audit (read only), GL1 (PR #177), GL3 (PR #180) | backups failing: 2 missing secrets |
| 2026-12-25 | Opus | GL3 auth review: no hole; config findings doc | Neon Console items Truong-only |
| 2026-12-25 | Opus | Fixed CodeQL ReDoS in gl1 test on both PRs; merged GL1 fix into #180 | CI re-running; check-in armed ~04:36Z |
