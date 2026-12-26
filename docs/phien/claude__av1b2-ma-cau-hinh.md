# Branch handoff: claude/av1b2-ma-cau-hinh

## Feature / goal
AV1 (web): follow OWASP ASVS 5.0 level 3. This branch is part 3 of lot B (code and config fixes).
Read `docs/phien/AV1_GIAO_THUC.md` and `docs/bao_mat/CHUAN.md`. The single source of truth is `docs/bao_mat/ASVS_5_0.csv`.
This repo is PUBLIC: describe gaps in general terms only. Reply to Truong in Vietnamese.

## Plan
- [x] Lot A: audit all rows (PR #202, base main; accepted by the parent session)
- [x] Lot B part 1 and 2 (PR #204, base claude/av1-asvs; accepted by the parent session)
- [x] Lot B part 3 (PR #206, base claude/av1b-ma-cau-hinh; awaiting parent review)
- [ ] After #202 and #203 (DN1) are on main: finish #204 (see Next steps)
- [ ] Remaining lot B rows
- [ ] Lots C and D (only when the parent says so)

## Current state
- Done: all of the above pushed. Local checks passed (vitest 1795, lint, typecheck, next build, kiem-csp, kiem_nhanh).
- Counts: dat 96, nha_cung_cap 14, khong_ap_dung 74, mot_phan 74, chua_dat 87. Level 1: 26/7/12/18/7.
- In progress: nothing. CI on #202, #204, #206 not finished when last seen.
- Not verified: headers on the live Vercel site (parent measures after deploy); Neon /token 401 on the real service
  (tests use a fake); real Blob upload with the magic-byte check.

## Branch claude/av1b3-ma-cau-hinh (stacked on this one)
- Parent decisions: state-changing GET removed (join by button); xoaDongY clears both names; policy names updated.
- #202 is now inside combined PR #207: do not push to #202. When the parent says #207 is on main, merge main once
  into the lot B branch, finish the vao cookie rows, point #204 at main.

## Decisions and gotchas
- The parent session (session_01YVAyu1mUWtyXB18NTvNPXo) coordinates and merges. Report with send_message. Never merge.
- Do NOT push to #204 unless its CI is red.
- Do NOT change tests/test_bm4_cam_ket.py K4 and do NOT run migration 20261228100000_av1_sha256.sql on main Neon:
  the parent is asking Truong. If he agrees, the seed MD5 change goes into the SAME migration file.
- Backup encryption stays as is (GnuPG AES-256); rows 11.3.x stay open with that reason.
- DN1 is editing SignInForm, sign-in/actions, lib/auth/flows, neon-api, vao and gan_actions: stay out until merged.
- Never turn off email+password or sign-up in Neon Auth: code sign-in and first-time email OTP depend on them.
- If a level 1 row needs a product decision: stop on it and tell the parent (reported: 11.4.1, 11.3.2, 3.5.3).
- `next.config.ts` headers: later entries win; `/api/media` is excluded from the API rule (route sets its own CSP).
  A blocking CSP on Next's 404 shell leaves the page blank, so dot-path 404s get the nonce CSP from `proxy.ts`.
- `npx next start` leaves a `next-server` child: kill it by pid after checks, or the next start reuses a stale build.

## Next steps
1. Handle CI results / review comments on #202, #204, #206 (fix red yourself).
2. When the parent says #202 and #203 are on main: merge main once into claude/av1b-ma-cau-hinh (keep both sides in
   web.yml, CHANGELOG, registry, TIEN_DO), point #204 at main, rename the remaining vao cookies (cm_tb, cm_goi_y_gan,
   cm_su_kien_vao, cm_gan_loi) to __Host- while still reading old names; then 3.3.1 / 3.3.3; then 3.7.2 host allowlist.
3. Remaining lot B rows: 1.1.1, 1.3.3, 2.2.1, 2.2.3, 2.4.1, 4.3.1, 13.2.2, 15.2.3, 15.3.2, 15.3.6, 15.3.7, 16.5.3,
   then level 3 rows (see CSV, column lo = B).

## Files touched
- docs/bao_mat/{ASVS_5_0.csv,CHUAN.md}: statuses and counts
- web/next.config.ts, web/src/proxy.ts: CSP on every response
- web/src/components/CanhPhien.tsx, web/src/lib/auth/trang_thai_phien.ts, web/src/app/api/auth/phien/route.ts,
  web/src/components/trang/KhungCong.tsx: portal pages reload when the session is gone
- web/src/lib/media/phuc_vu.ts: CSP on media errors
- web/tests/av1b2_bao_mat.test.ts (new), web/tests/av1b_bao_mat.test.ts

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-26 | Sonnet | Lot A, lot B parts 1-3; PRs #202, #204, #206 | handoff written at ~400k context |
