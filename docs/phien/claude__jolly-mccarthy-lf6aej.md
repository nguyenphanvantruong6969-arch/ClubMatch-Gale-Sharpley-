# Branch handoff: claude/jolly-mccarthy-lf6aej

> Language: English. Reply to Truong in Vietnamese unless Truong writes in English. PR: #305 (base main).

## Feature / goal
Web only. NH1: Truong's friend found the student and management pages "plasticky"; soften the student registration form.
NH2: Truong asked to use as few words and instructions as possible on the portals. Temporary item codes NH1, NH2.

## Plan
- [x] NH1: countdown without outer box, club card as one hairline box, thin grey seat bar, no dashed disabled button, faint box shadow
- [x] NH2: shorter portal copy (VI and EN), four obvious intros removed
- [x] Push, PR #305, subscribe
- [ ] CI green on the head that holds NH2
- [ ] Truong reviews and says whether to merge (not merged; do not merge without Truong's word)

## Current state
- Done: code and docs pushed (head 1b1a335 plus this handoff commit). PR title and body cover NH1 and NH2.
- Tests on the last run: `cd web && npm test` 2404 pass, lint and typecheck clean, `next build` ok, `kiem_nhanh.py` 7/7.
- Browser checks passed locally: so-khung-cho, kiem-phong-chu, kiem-dung-yen, kiem-lan-bam. kiem-phan-ung passed on NH1.
- `kiem-trang-cong` fails one item locally (blank line on /dang-nhap at 360px, "6-digit code"); it failed the same with NH1 stashed while CI on main was green.
- `tests/av1l_dau_vao.test.ts` failed once in a full run (requestOtp missing), passed 3 times alone and in the next full run.

## Decisions and gotchas
- Wording (Truong, 2026-12-29): short but gentle; use "liên lạc với", never "hỏi" / "báo"; no clipped orders. No "vui lòng" or "please" (test).
- A `next start` left by a check keeps port 3000; the next run then measures the old build. Kill by PID.
- NH1 drops the outer box of the countdown, which reverses part of Truong's 2026-12-28 fact-box look. Told Truong.
- Club card border uses `--border`, below the 3:1 of law L13. Told Truong.
- `.seat-text` must keep tabular digits (CI measures it). `.notice-canh` fill and `.tt-gon` shadow token are locked by hd1 tests.
- Not touched: public pages, legal and consent text, `ketQua.lyDo.*`, `dangKy.goiY.thatLong` (locked by a test).
- Tests that lock wording rules: `tu_vung` (some strings must say "hoc sinh"), `gg1_chung` (blocking errors need ". Hãy ", no "mình"), `loi_thong_bao`.
- Local browser checks need `chromium.launch({ executablePath: "/opt/pw-browsers/chromium" })` (temporary copy of the script, delete after).
- Screenshots of every page with fake data: `SOI_OUT=<dir> npx vitest run --config scripts/soi/vitest.config.ts && node scripts/soi/chup.mjs <dir>` after `next build`.

## Next steps
1. On PR events: check CI on the current head, fix real failures (merge main if conflicting; no rebase).
2. A safety-net check-in is scheduled for 2026-12-29T14:38Z (trig_01XQkKvbMc9F7T3UgJNDzPUw).
3. If Truong circles a spot that still looks plastic, fix it here. Untried idea: neutral page background instead of the warm pink one (Truong chose the pink on 2026-12-27).

## Files touched
- web/src/app/{globals,ui,tokens}.css: NH1 styles
- web/src/components/dang_ky/DangKyForm.tsx: unused seat-over class removed
- web/messages/{vi,en}.json: NH2 copy
- web/src/app/[locale]/{a/[org]/nhat-ky,parent,s/[org]/phieu,t/[org]/danh-sach}/page.tsx: intro removed
- web/src/lib/giao_dien/hinh_trang.ts: regenerated skeleton shapes
- web/tests/nh1_bot_nhua.test.ts (new), web/tests/ct2_trang.test.ts (new wording)
- DESIGN.md, CHANGELOG.md, docs/ke_hoach/TIEN_DO.md

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-29 | Sonnet | NH1 and NH2 built, tested, pushed to PR #305 | waiting on CI and Truong |
