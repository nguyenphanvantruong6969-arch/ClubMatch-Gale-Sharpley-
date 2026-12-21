# Branch handoff: claude/bs5-mat-mang

> Fresh session: read CLAUDE.md, `docs/phien/BS_GIAO_THUC.md` (§0 and §BS5), then this file. Cap 150 lines.

## Feature / goal
BS5 — dùng khi mất mạng (service worker). Full spec: `docs/phien/BS_GIAO_THUC.md` §BS5. Size M.

## Plan (written by Opus; ticked by Sonnet)
- [x] Read §0 + §BS5 and the files it names (grep + sed ≤ 80 lines)
- [x] Lots as listed in §BS5, test first, one commit per lot
- [x] Checks (§0), CHANGELOG entry, TIEN_DO line, merge origin/main, push, PR, subscribe

## Current state (overwrite each handoff)
- Done: L1 (sw.js, sw-quy-tac.js, offline.html, DangKyOffline, headers, manifest comment, tests, kiem_offline.mjs); CHANGELOG, TIEN_DO.
- Tests: web lint/typecheck/build xanh; vitest 744/746: 2 test bảo vệ cũ (`ung_dung_cai_dat.test.ts`) đỏ có chủ đích. kiem_nhanh 7/7.
- Open problems: Needs Truong = `docs/phien/BS5_DE_XUAT_SUA_BAO_VE.md` (không tự nới test bảo vệ). Playwright offline OK (scripts/kiem_offline.mjs).

## Decisions and gotchas (keep short)
- Four other BS sessions run in parallel; obey the shared-file rules in §0.

## Next steps (ordered)
1. Checker, merge origin/main, push, PR (draft), subscribe, fix CI other than the 2 known tests.

## Files touched
- web/public/{sw.js,sw-quy-tac.js,offline.html}, web/src/components/DangKyOffline.tsx, layout.tsx, next.config.ts, manifest.ts, web/tests/mat_mang.test.ts, web/scripts/kiem_offline.mjs

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-15 | Opus | branch planned | |
| 2026-12-15 | Sonnet | BS5 L1 built, checks run | guard test not touched |
