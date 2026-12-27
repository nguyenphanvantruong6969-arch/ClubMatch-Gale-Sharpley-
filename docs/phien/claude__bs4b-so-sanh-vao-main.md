# Branch handoff: claude/bs4b-so-sanh-vao-main

## Feature / goal
BS4 (term comparison, read-only) from PR #103 never reached main: it merged into the old branch claude/exciting-wozniak-ld0fex on Dec 15. Truong said on Dec 27: "Yes, bring it over". This branch merges claude/bs4-so-sanh-hoc-ky into current main and adapts it.

## Current state
- Done: merged; migration renumbered to 20261231100000 and uses app.pa_mo_khoa (LT4) instead of is_platform_admin(); page rewritten to current portal conventions; chart as HTML bars (no text under 15 px, dark mode via tokens); wording follows GG1/GG3/PX3/PX31; route logs refusals; skeleton entry a/so-sanh.
- Tests: tests/test_bs4_so_sanh_hoc_ky.py + test_bm2_quet_definer.py pass locally (PG16); full vitest 2086/2086; tsc, eslint clean.
- Open: migration 20261231100000 NOT run on Neon main; it needs Truong's own yes. Without it the page shows the general load error instead of breaking.

## Decisions and gotchas
- Kept behaviour (metrics, thresholds, ?thu=1 simulated terms, Excel export). Chosen run is always round 1 (bs2 constraint), so no vong filter needed.

## Files touched
- web/neon/migrations/20261231100000_bs4_so_sanh_hoc_ky.sql, tests/test_bs4_so_sanh_hoc_ky.py
- web/src/app/[locale]/a/[org]/so-sanh/page.tsx, web/src/components/so_sanh/BieuDoCot.tsx, web/src/app/api/so-sanh/[org]/route.ts
- web/src/app/[locale]/a/[org]/hoc-ky/page.tsx, web/src/app/globals.css, web/src/lib/giao_dien/khung_cho.ts, web/messages/{vi,en}.json, web/tests/av1l_dau_vao.test.ts

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-27 | Claude | port to main | CI watch task |
