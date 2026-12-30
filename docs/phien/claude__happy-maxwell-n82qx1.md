# Branch handoff: claude/happy-maxwell-n82qx1

## Feature / goal
Web UI clean-up asked by Truong on 2026-12-30: less text, clearer hierarchy, phone layout fixes. Temporary item codes NM7 to NM14. All in PR 312 (base main).

## Plan
- [x] NM7 remove redundant lines around titles (skeletons regenerated)
- [x] NM8 main button full width below 40rem
- [x] NM9 seat offer read as seat, deadline, action
- [x] NM10 same order on other deadline / irreversible pages (`HanLon`)
- [x] NM11 underlines under diacritics, back links not underlined, GMT+7, tabs on one row
- [x] NM12 every tab bar looks like tabs
- [x] NM13 sliding tab bar (`VachTab`)
- [x] NM14 press ring, day tabs and admin menu slide, progress celebration (`PhanHoiVui`)
- [x] NM15 progress page compact, reminder button locks for 24 h, side bar fold animates
- [x] NM16 compact footer when signed in, full-height admin panel, progress table, soft badge
- [ ] Merge PR 312 (needs Truong's explicit yes)

## Current state
- Done: all of the above, pushed up to 319ce2f plus this handoff.
- Tests: web `npm test` 2515 passed, lint, typecheck, `so-khung-cho` 126/126, `kiem-thang-hang` 0 offsets (local). CI on 319ce2f not yet reported.
- Open: Truong marked the "Vong 2" row (student result page) with two red strokes; meaning unknown. Asked once: merge it into one link, or keep.

## Decisions and gotchas
- Do NOT merge without Truong's approval (asked several times, not yet given; "yes do it the full width" approved only NM8).
- CSS in `motion.css` / `bam.css` is unlayered and beats `@layer` rules in globals.css.
- After UI changes: `npx next build && npx vitest run --config scripts/soi/vitest.config.ts`, `node scripts/rut-khung-cho.mjs`, build + soi again, then `so-khung-cho.mjs scripts/soi/out`.
- "browser check 3/3" language-switch timing failed once (flaky sample); re-run once, passed.
- Reply to Truong in Vietnamese when they write Vietnamese; call them "Truong", "em".

## Next steps
1. Wait for CI events on PR 312; fix red.
2. Merge only when Truong says so.
3. Scan suggestions not yet asked for: wide tables need sideways swipe on phones; long admin term page; very long club names in h1.

## Files touched
- web/src (pages, components, ui/HanLon.tsx, globals.css, motion.css, giu_cho.css, lib/giao_dien/hinh_trang.ts)
- web/messages/{vi,en}.json, web/tests/nm9, nm11, nm12, nt1, th1; DESIGN.md, CHANGELOG.md, docs/ke_hoach/TIEN_DO.md

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-30 | Sonnet | NM7 to NM12, PR 312 opened and updated | waiting on CI and merge approval |
| 2026-12-30 | Sonnet | NM13 sliding tab bar | checked in browser on 3 tab bars; vong-2 and danh-sach bars not exercised |
| 2026-12-30 | Sonnet | NM14 press and progress animations | browser-checked; CI pending |
