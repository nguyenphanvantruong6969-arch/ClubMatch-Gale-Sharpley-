# Branch handoff: claude/serene-shannon-x2mf2j

> A fresh session reads CLAUDE.md, then THIS file.

## Feature / goal
PR 303 (web only). TD1: the English demos use English sample names. TD2: the landing page says what ClubMatch is and how to use it, with real product screens in Apple-style tiles (Truong, 2026-12-29: a real user's feedback plus "add pictures of our product like apple.com/vn and label their advantage"). TD1/TD2 are temporary codes.

## Plan
- [x] TD1 English names in the demos
- [x] TD1 reserve width for both languages; widen the /demo SVG
- [x] TD2 hero sentence and "Xem cách dùng" link
- [x] TD2 four tiles with product pictures (VI, EN)
- [ ] CI green on PR 303
- [ ] Merge: only if Truong says so (asked, no answer yet)

## Current state
- Done so far: all code pushed; last code commit 6bc16c7. PR body is up to date.
- In progress: CI on the newest head. This handoff commit restarts it.
- Tests: web `npm test` 2400/2400; `kiem_nhanh.py` 7/7 (run before the last two-string edit in en.json); local browser checks all pass except one in `kiem-trang-cong.mjs`.
- Open problem (local only): `kiem-trang-cong` flags "We will send a 6-digit code to this address." on the sign-in page (empty reserved line at 360 px). This branch does not touch that page; CI ran that job green on 9f567a7. If CI job "Kiem bang trinh duyet (2/3)" fails on it, fix the two sentence lengths in `web/messages`.

## Decisions and gotchas
- Sample data keeps Vietnamese names; only the display layer swaps them (`web/src/lib/demo/ten.ts`).
- Pictures: PNG directly in `web/public/` (`av1b2_bao_mat.test.ts` allows no webp and no subfolder). Retake: `npx next build && npx vitest run --config scripts/soi/vitest.config.ts && node scripts/chup-anh-san-pham.mjs`, then build again. A build without re-running soi leaves the screens without CSS (the script now stops).
- Pictures are screenshots with simulated data, not photographs. Never present generated images as real photos.
- Button colours, borders, press feedback unchanged (PM1, PX28). Ask which button bothers the user before restyling.
- Sliding benefit cards partly repeat the new tiles; left as is (VL3).
- Local Chromium differs from CI's Playwright: run `.mjs` checks from a temp copy with `executablePath: '/opt/pw-browsers/chromium'`, and delete the copy.
- CI only runs on push; at 360x640 the hero button must stay above the cookie bar (keep the hero lede short).

## Next steps
1. Wait for PR events; fix any red job.
2. Merge when Truong asks.
3. Optional: ask new visitors what the site is for before restyling buttons.

## Files touched
- web/src/lib/demo/ten.ts, components/trang/*Demo.tsx, demo_chung.tsx, components/demo/DemoClient.tsx: TD1
- web/src/components/trang/CachDung.tsx, app/[locale]/page.tsx, globals.css, messages/{vi,en}.json: TD2
- web/scripts/chup-anh-san-pham.mjs, public/anh-*.png, scripts/soi/d_hs.render.ts: pictures
- web/src/components/dang_ky/DangKyForm.tsx: middle dot replaced by a comma
- web/tests/px5_mo_phong.test.ts, px9_trang_chu.test.ts: TD1 tests
- CHANGELOG.md, docs/ke_hoach/TIEN_DO.md

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-29 | Sonnet | TD1 and TD2 built, checked, pushed to PR 303 | waiting on CI and Truong's merge decision |
