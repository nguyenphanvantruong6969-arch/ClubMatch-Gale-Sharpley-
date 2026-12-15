# Branch handoff: claude/great-johnson-y4pfqa

> Purpose: a fresh session reads CLAUDE.md, then THIS file, and can continue without the old chat.

## Feature / goal
Truong (2026-12-15): add many animations (ideas from github.com/ibelick/motion-primitives), make the web
faster to load, handle ~10x users, make it usable for real users. Item codes UI10 (motion), UI11 (speed +
load), UI12 (real-user polish). Web only; no DB, auth or engine change.

## Plan
- [x] UI11: trim client i18n payload (NS_CHUNG + <TinNhanKhach> per page); font preload off; PortalTabs next/link
- [x] UI11: seat-counter polling with add-only jitter + backoff (lib/dang_ky/hoi_cho.ts)
- [x] UI10: motion.css + chuyen_dong components, wired on home / header / FAQ / how / research / prose
- [x] UI12: error.tsx, global-error.tsx, loading.tsx skeletons, security headers
- [x] Tests, CHANGELOG, TIEN_DO, DESIGN.md
- [ ] CI green on the PR; Truong merges

## Current state
- Done: all of the above; web lint, typecheck, vitest 720/720, next build, kiem_nhanh 7/7 pass locally.
- Measured (local, Slow 4G sim, 4x CPU, median of 3): LCP ~900-1040 ms -> ~850-890 ms; bytes -10..20 %;
  home HTML gzip 39 KB -> 10 KB. Not 10x: React + Next runtime (~165 KB gz JS) and fonts (~100 KB) dominate.

## Decisions and gotchas
- No `motion` npm dependency: CSS scroll-driven animations + 3 tiny client components, to keep the speed goal.
- `experimental.inlineCss` tried and REVERTED: it duplicates the CSS inside the RSC payload (HTML 150 KB).
- Seat poll jitter is add-only (15-21 s): web/tests/dang_ky.test.ts requires never faster than 15 s.
- DESIGN.md forbids gradient text and gold outside the draw: shimmer uses mask, trail/glow use clay.
- When measuring with `next start`, kill the old server first: a stale server serves HTML whose CSS 404s.

## Next steps
1. Fix CI if red. 2. Optional: drop font weight 500 (saves ~25 KB) if Truong accepts the design change.

## Files touched
- web/src/app/motion.css, web/src/components/chuyen_dong/*, web/src/lib/chuyen_dong/tro_chuot.ts: UI10
- web/src/i18n/tin_nhan_khach.ts, web/src/components/TinNhanKhach.tsx, layout.tsx, 3 pages: UI11 i18n
- web/src/lib/dang_ky/hoi_cho.ts, DangKyForm.tsx, api/dang-ky/[term]/cho/route.ts: UI11 load
- web/src/app/[locale]/error.tsx, web/src/app/global-error.tsx, */loading.tsx, components/trang/DangTai.tsx, next.config.ts: UI12
- web/src/components/ChuCoDinh.tsx, LocaleSwitch.tsx, NavLinks.tsx, TaiKhoanNav.tsx, layout.tsx (navMoiNgonNgu): UI13 VI/EN steadiness
- web/src/app/globals.css (.stub, .demo-dock), web/messages/*.json, DESIGN.md: UI14 stub, UI15 dock + copy

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-15 | Opus | UI10-UI12 implemented, tested, measured | PR opened |
| 2026-12-15 | Opus | UI10-FIX1 shimmer; UI13-UI15 (PR #102) | VI/EN header shift 34 px -> 0; dock height constant; copy smoothed |
