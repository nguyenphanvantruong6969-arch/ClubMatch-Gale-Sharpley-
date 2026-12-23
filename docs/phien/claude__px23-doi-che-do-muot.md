# Branch handoff: claude/px23-doi-che-do-muot

## Feature / goal
Home page polish asked for by Truong on 2026-12-23: wording (PX18), touch feedback (PX19), opening and scroll motion (PX20),
flat primitives (PX21), larger type and no sample-data lines (PX22), smooth light/dark and VN/EN switches (PX23).

## Plan
- [x] PX18 to PX22: PR 153, merged (38f0990).
- [x] PX23: PR 155, merged (6f86a2b).

## Current state
- Done so far: both PRs merged on green CI (45/45 each) and deployed to https://clubmatch-mauve.vercel.app.
- Checked on production: PX18 to PX22 at 1920 and 390 px; VN/EN switch takes about 0.1 to 0.15 s with no flash.
- Not checked on production: the light/dark click. Vercel's default firewall challenged the automated browser (403,
  `x-vercel-mitigated: challenge`) after many loads. An earlier build of PX23 passed on the preview (29 frames, no error),
  and the new CSS is served in production. Truong was asked to try it once.
- In progress: nothing. Open problems: none known.
- Tests: `cd web && npm test` (1236 passed).

## Decisions and gotchas
- Truong: single sentences without a comma in the middle; "học sinh", not "bạn", in the benefit cards. Do not add commas to his wording.
- Simulated-data lines are gone from the home page; the whole-school demo says "trường mô phỏng" in its intro because it shows figures.
- Entrance animations: clearing `html[data-giu-yen]` on a timer restarts them. It is cleared only on a real page change.
- Theme switch: one View Transition (circle from the button), not per-element color transitions. Fallback: `.doi-giao-dien`.
- Language switch uses `next/link` with `getPathname`: the next-intl Link never prefetches a language change and sends vi through `/vi`.
- `scale` belongs to touch feedback (`ChamNay.css`); scroll reveal uses `translate` and `opacity` only.
- No endless animation; everything is off under reduced motion.
- Card titles fit one line at 1184 px and wider with 2 px to spare ("Phần mềm chạy offline bảo mật"); measure after any change.
- Messages contain non-breaking spaces; exact-match edits can miss them.
- Playwright: `locator.click()` scrolls before clicking the sticky header; use `page.mouse.click`. Do not hammer production.
- `md3_phat_ma.test.ts` (800 forms under 10 s) can fail locally when the machine is busy; rerun it alone.

## Next steps (ordered)
1. If Truong reports a problem with the light/dark button, start at `web/src/lib/giao_dien/che_do.ts` and `web/src/app/ui.css`.
2. Offered, not requested: drop sample-data notes on other pages (`/demo`); review signed-in pages at the larger type size;
   change "công khai thông tin" to "công khai cách bốc thăm" in the lottery card.

## Files touched
- web/src/components/trang/: LoiIch, LuoiCham, DaiHinh, TheoChuot, LogoLon, ChamNay.css, MoDau.css, KhoiHinh.css, *Demo.tsx
- web/src/components/: ChuyenCheDo, LocaleSwitch, ResultBlock
- web/src/lib/giao_dien/che_do.ts, web/src/app/{globals,ui}.css, web/messages/{vi,en}.json
- web/tests/: px2, px5, px9, px19, px20, px21, doi_ngon_ngu; DESIGN.md, CHANGELOG.md, docs/ke_hoach/TIEN_DO.md

## Session log (append only, newest last)
| Date | What was done | Notes |
|---|---|---|
| 2026-12-23 | PX23 done | merge after PR 153 |
| 2026-12-23 | PR 153 and PR 155 merged and deployed | light/dark click on production left for Truong to confirm |
