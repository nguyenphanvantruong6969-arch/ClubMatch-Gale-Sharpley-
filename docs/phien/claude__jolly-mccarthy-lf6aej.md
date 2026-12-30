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
- NH1 to NH6 are on PR #305. Last change: the three-step bar of the registration form moved into the bottom button bar.
- Truong (2026-12-30): "Xong thì merge" = merge PR #305 into main once CI is green on the latest head.
- Local: `npm test` 2410 pass, lint, typecheck, build, so-khung-cho 126/126, kiem-phong-chu 0, kiem-dung-yen 0, kiem-lan-bam ok, kiem-trang-cong one known env failure, kiem_nhanh 7/7.

## Decisions and gotchas
- Wording (Truong, 2026-12-29): short but gentle; use "liên lạc với", never "hỏi" / "báo"; no clipped orders. No "vui lòng" or "please" (test).
- A `next start` left by a check keeps port 3000 (kiem-trang-cong uses 3100); the next run then hits the old server or hangs. Kill by PID.
- Before/after pictures: build `git archive origin/main web` in the scratchpad; keep that tree until the pictures are rendered, its HTML links to its CSS.
- `.portal` is a grid: the student side line is absolute with `grid-row-start: 2`, else it sticks to the sheet's top.
- A halo wider than the gap above a two-column sheet washes over the term title (the sheet is animated, so its shadow paints above earlier text). Keep the two-column halo within 1.25rem.
- `.ten-phu` sets display: block and comes late in globals.css; it beats single-class flex rules.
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
1. On the CI event for the latest head: if green and mergeable, merge PR #305 (Truong asked). Fix real failures first.
2. After merge: check main's CI and report; unsubscribe from the PR.

## Files touched
- web/src/app/{globals,ui,motion,tokens}.css: NH1, NH3, NH4 styles
- web/src/components/dang_ky/{DangKyForm,ChiTietClb,HanDangKy}.tsx (DemNguoc.tsx removed)
- web/src/components/{diem_danh/DsClbDiemDanh,giao_vien/TrangGiaoVienView,PortalTabs,trang/KhungCho}.tsx
- web/src/app/[locale]: s/thu-thach, t/diem-danh, the two admin term pages; NH2 intro removals in four pages
- web/messages/{vi,en}.json, web/src/lib/giao_dien/hinh_trang.ts (regenerated), web/scripts/kiem-trang-cong.mjs
- web/tests: nh1_bot_nhua (new), ct2_trang, bt1_chu_de, gg1_d, hd1_dong_ho, hd1_hop_du_kien, gv1_trang_giao_vien, pc1_phan_cap
- DESIGN.md, CHANGELOG.md, docs/ke_hoach/TIEN_DO.md

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-29 | Sonnet | NH1 and NH2 built, tested, pushed to PR #305 | waiting on CI and Truong |
| 2026-12-29 | Sonnet | NH3 built from the approved mockup, checked and pushed to PR #305 | waiting on CI and Truong |
| 2026-12-30 | Sonnet | NH4: open/closed status and the other tabs | pushed to PR #305, waiting on CI and Truong |
| 2026-12-30 | Sonnet | Laptop before/after pictures; fixed glued attendance facts; handoff | waiting on Truong |
| 2026-12-30 | Sonnet | NH5: soft edge between the white sheet and the pink canvas | pushed to PR #305 |
| 2026-12-30 | Sonnet | NH6: progress as a line with ticks | pushed to PR #305 |
| 2026-12-30 | Sonnet | Step bar moved to the button bar; Truong asked to merge when done | waiting for CI |
