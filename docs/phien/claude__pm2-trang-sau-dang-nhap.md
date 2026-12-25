# Branch handoff: claude/pm2-trang-sau-dang-nhap

## Feature / goal
PM2 (size M): calmer, better aligned signed-in pages. Spec: `PM_GIAO_THUC.md` sections 1, 2, 4, 5, 6.

## Current state
- Done: the five items of section 4 and the pass over the other scenes; local web checks and the browser checks pass.
- Waiting: PM1 merges first (it messages this session). Then merge `origin/main`, retake soi pictures, fix, merge on green.

## Decisions and gotchas
- Side rows (`.hang-gap-tt`) left as they were: a wrapped state stays at the trailing edge. Left-aligning it would indent it by the room kept for the other language.
- Term page: DOM order stays (phase, side, club list); the grid places the list under the phase block from 64rem.
- px25 and dt6 tests read the FIRST `.table-wrap {` / `.table-wrap thead th {` rule, so overrides use `.bang-gon` / `.progress-table`.
- `kiem-dung-yen.mjs` and `kiem-trang-cong.mjs` call `chromium.launch()` without a path: on the cloud box run a temporary copy with `executablePath`.

## Files touched
- web/src/app/globals.css: PM2 rules
- web/src/app/[locale]/a/[org]/hoc-ky/[term]/page.tsx: club list wrapped in `.cot-duoi`
- web/tests/pm2_trang_sau_dang_nhap.test.ts
