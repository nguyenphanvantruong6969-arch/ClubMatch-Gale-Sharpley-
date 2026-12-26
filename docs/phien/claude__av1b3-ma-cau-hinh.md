# Branch handoff: claude/av1b3-ma-cau-hinh

## Feature / goal
AV1 (web): follow OWASP ASVS 5.0 level 3. This branch is part 4 of lot B (code and config fixes).
Read `docs/phien/AV1_GIAO_THUC.md` and `docs/bao_mat/CHUAN.md`. The single source of truth is `docs/bao_mat/ASVS_5_0.csv`.
This repo is PUBLIC: describe gaps in general terms only. Reply to Truong in Vietnamese.

## Plan
- [x] Lot A (PR #202, now folded into combined PR #207 by the parent; do not push to #202)
- [x] Lot B parts 1-2 (PR #204, base claude/av1-asvs; accepted)
- [x] Lot B part 3 (PR #206, base claude/av1b-ma-cau-hinh)
- [x] Lot B part 4 (PR #208, base claude/av1b2-ma-cau-hinh): join by button, xoaDongY clears both names
- [ ] After the parent says #207 is on main: merge main once into claude/av1b-ma-cau-hinh and finish #204
- [ ] Remaining lot B rows
- [ ] Lots C and D (only when the parent says so)

## Current state
- 3.5.3 finished (row now `dat`). Local checks passed (vitest 1805, lint, typecheck, next build, Chromium 360/1280).
- Parent told about #208 (session_01YVAyu1mUWtyXB18NTvNPXo). Nothing in progress. CI not finished when last seen.
- Not verified: live Vercel headers, real Google sign-in with a remembered invite, Neon /token 401, real Blob upload.
- Parent: no new stacked lot until #207 is on main and lot B has landed.
- One local commit (checking line while claiming) is NOT pushed: the parent asked to push it together with the main merge.

## Decisions and gotchas
- The parent session coordinates and merges. Never merge. Report with send_message.
- Do NOT push to #204 unless its CI is red (until the parent says to merge main).
- Do NOT change tests/test_bm4_cam_ket.py K4 and do NOT run migration 20261228100000_av1_sha256.sql on main Neon:
  the parent is asking Truong. If he agrees, the seed MD5 change goes into the SAME migration file.
- Backup encryption stays as is; rows 11.3.x stay open with that reason.
- DN1 edits SignInForm, sign-in/actions, lib/auth/flows, neon-api, vao, gan_actions: stay out until merged.
  #208 also edits sign-in/page.tsx: expect a conflict there.
- Never turn off email+password or sign-up in Neon Auth: code sign-in and first-time email OTP depend on them.
- The new privacy-page sentence about __Host- needs Truong's wording approval.
- `next.config.ts` headers: later entries win; `/api/media` is excluded from the API rule. Dot-path 404s get the
  nonce CSP from `proxy.ts`. After `npx next start`, kill the `next-server` child by pid.

## Next steps
1. Handle CI results / review comments on #204, #206, #208 (fix red yourself).
2. When #207 is on main: merge main once into claude/av1b-ma-cau-hinh (keep both sides in web.yml, CHANGELOG,
   registry, TIEN_DO), point #204 at main, rename vao cookies (cm_tb, cm_goi_y_gan, cm_su_kien_vao, cm_gan_loi) to
   __Host- while still reading old names (also update the privacy sentence), then rows 3.3.1 / 3.3.3 and 3.7.2.
3. Remaining lot B rows: see CSV rows with lo = B (level 1 first: 2.2.1; then level 2 and 3).

## Files touched (this branch)
- web/src/app/[locale]/join/{actions.ts,page.tsx}, sign-in/page.tsx: join by button
- web/src/components/thanh_vien/{QuenMaNho.tsx,OMaMoi.tsx}
- removed web/src/app/api/moi/dung-ma/route.ts and web/src/lib/thanh_vien/dung_ma.ts
- web/src/lib/dong_y_cookie/dong_y.ts, web/messages/{vi,en}.json
- web/tests/av1b3_ma_moi.test.ts (new)

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-26 | Sonnet | Lot A, lot B parts 1-3; PRs #202, #204, #206 | handoff written at ~400k context |
| 2026-12-26 | Sonnet | Lot B part 4; PR #208 | second handoff |
