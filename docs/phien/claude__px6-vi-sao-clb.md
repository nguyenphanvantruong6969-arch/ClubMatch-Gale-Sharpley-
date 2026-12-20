# Branch handoff: claude/px6-vi-sao-clb

> Read CLAUDE.md, then `docs/phien/PX_GIAO_THUC.md` (§0 answers are final), then this file.

## Feature / goal
PX6: card "Vì sao bạn vào câu lạc bộ này?" on the student result page, ONLY from data the page already reads under RLS. Stacked on claude/px5-mo-phong-gs (PR #124).

## Plan
- [x] test first: web/tests/px6_vi_sao_clb.test.ts
- [x] lib/phan_bo/duong_di.ts (pure), components/ket_qua/ViSaoClb (server), page integration, px6 messages vi/en
- [x] CHANGELOG, TIEN_DO, web checks, kiem_nhanh 7/7
- [ ] PR (base = px5 branch), subscribe, fix red CI

## Current state
- Done: all code + local checks (lint, typecheck, 773 tests, build).
- Checker (subagent) fixes applied: rank-less accepted line, chuaDat without number, "bạn khác" wording.
- Not verified: rendering on a real signed-in result page (needs Neon + auth); only unit + build.

## Decisions and gotchas
- Copy uses "bạn" (matches existing ketQua page), not "em" from the registry title.
- Lottery CUT-OFF is not in `allocation_result.lines` (only n_hoa, k_cho, own lottery_no): card shows own number and tie size, not a cut-off. Needs Truong if a cut-off is wanted (would need a new column or function = schema change).
- Choices ranked after the accepted one are "không cần xét": derived from rank order for display only (invariant 2 untouched).

## Files touched
web/src/lib/phan_bo/duong_di.ts, web/src/components/ket_qua/ViSaoClb.{tsx,css}, web/src/app/[locale]/s/[org]/ket-qua/page.tsx, web/messages/{vi,en}.json, web/tests/px6_vi_sao_clb.test.ts, CHANGELOG.md, docs/ke_hoach/*

## Session log
| Date | Model | What | Notes |
|---|---|---|---|
| 2026-12-20 | Sonnet | PX6 implemented | |
