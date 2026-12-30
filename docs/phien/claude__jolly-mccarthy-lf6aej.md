# Branch handoff: claude/jolly-mccarthy-lf6aej

> Language: English. Reply to Truong in Vietnamese unless Truong writes in English. PR: #305 (base main).

## Feature / goal
Web only. NH1: Truong's friend found the student and management pages "plasticky"; soften the student registration form.
NH2: Truong asked to use as few words and instructions as possible on the portals. NH3: Truong approved ("yess") a mockup of the student registration page modelled on Apple's pages: one-line club rows,
deadline sentence, day buttons; icons, short descriptions and seat bars leave the list; seat counts stay. NH4: Truong asked (in Vietnamese) to show open/closed instead of days left, and to apply the look to the other tabs without
stopping to ask. Temporary item codes NH1 to NH4.

## Plan
- [x] NH1: countdown without outer box, club card as one hairline box, thin grey seat bar, no dashed disabled button, faint box shadow
- [x] NH2: shorter portal copy (VI and EN), four obvious intros removed
- [x] Push, PR #305, subscribe
- [x] NH3: mockup built into the real registration page, tests and DESIGN.md updated
- [x] NH4: open/closed status; student challenges, read-ahead page, teacher home and attendance in the same style
- [ ] CI green on the head that holds NH4
- [ ] Truong reviews and says whether to merge (not merged; do not merge without Truong's word)

## Current state
- Done: NH1 to NH4 on PR #305.
- Last local run: `cd web && npm test` 2403 pass; so-khung-cho 126/126, kiem-phong-chu, kiem-dung-yen, kiem-lan-bam pass.
- Do not export the dummy build env when running tests (av1l fails with TURNSTILE_SECRET_KEY set).
- Open question to Truong (unanswered): hide the seat counts during registration (FA_DAA_VISION.md section 4.3)? Keep them until Truong says.

## Decisions and gotchas
- Wording (Truong, 2026-12-29): short but gentle; use "liên lạc với", never "hỏi" / "báo"; no clipped orders. No "vui lòng" or "please" (test).
- A `next start` left by a check keeps port 3000; the next run then measures the old build. Kill by PID.
- `.portal:has(> .tab-cong)` narrows student and teacher tab pages; admin tabs pass `rong` to keep their width; `.hai-cot` pages are exempt.
- Ledger rows (`.hang`) now switch on the list's width (container query), not the window's; the narrow column had crushed the club name.
- px24 forbids pill-shaped buttons, so the mockup's rounded day and continue buttons were built with the normal radius.
- The warm page background stays (design rule 11), although the mockup was plain white.
- At 360px the first club's name and circle must stay above the action bar (kiem-trang-cong BT12): phone spacing is tight.
- `.seat-text` must keep tabular digits (CI measures it). `.notice-canh` fill and `.tt-gon` shadow token are locked by hd1 tests.
- Not touched: public pages, legal and consent text, `ketQua.lyDo.*`, `dangKy.goiY.thatLong` (locked by a test).
- Tests that lock wording rules: `tu_vung` (some strings must say "hoc sinh"), `gg1_chung` (blocking errors need ". Hãy ", no "mình"), `loi_thong_bao`.
- Local browser checks need `chromium.launch({ executablePath: "/opt/pw-browsers/chromium" })` (temporary copy of the script, delete after).
- Screenshots of every page with fake data: `SOI_OUT=<dir> npx vitest run --config scripts/soi/vitest.config.ts && node scripts/soi/chup.mjs <dir>` after `next build`.

## Next steps
1. On PR events: check CI on the current head, fix real failures (merge main if conflicting; no rebase).
2. A safety-net check-in is scheduled for 2026-12-29T15:39Z (trig_01MLptMnqgPFazrGvwMc5M8r).
3. If Truong circles a spot that still looks plastic, fix it here. Untried idea: neutral page background instead of the warm pink one (Truong chose the pink on 2026-12-27).

## Files touched
- web/src/app/{globals,ui,tokens}.css: NH1 styles
- web/src/components/dang_ky/DangKyForm.tsx: unused seat-over class removed
- web/messages/{vi,en}.json: NH2 copy
- web/src/app/[locale]/{a/[org]/nhat-ky,parent,s/[org]/phieu,t/[org]/danh-sach}/page.tsx: intro removed
- web/src/lib/giao_dien/hinh_trang.ts: regenerated skeleton shapes
- web/tests/nh1_bot_nhua.test.ts (new), web/tests/ct2_trang.test.ts (new wording)
- NH3: web/src/components/dang_ky/{DangKyForm,DemNguoc,ChiTietClb}.tsx, web/src/app/motion.css, web/scripts/kiem-trang-cong.mjs, five tests
- DESIGN.md, CHANGELOG.md, docs/ke_hoach/TIEN_DO.md

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-29 | Sonnet | NH1 and NH2 built, tested, pushed to PR #305 | waiting on CI and Truong |
| 2026-12-29 | Sonnet | NH3 built from the approved mockup, checked and pushed to PR #305 | waiting on CI and Truong |
| 2026-12-30 | Sonnet | NH4: open/closed status and the other tabs | pushed to PR #305, waiting on CI and Truong |
