# Branch handoff: claude/bs4-so-sanh-hoc-ky

> Fresh session: read CLAUDE.md, `docs/phien/BS_GIAO_THUC.md` (§0 and §BS4), then this file. Cap 150 lines.

## Feature / goal
BS4 — so sánh giữa các học kỳ. Full spec: `docs/phien/BS_GIAO_THUC.md` §BS4. Size M.

## Plan (written by Opus; ticked by Sonnet)
- [x] Read §0 + §BS4 and the files it names (grep + sed ≤ 80 lines)
- [x] Lots as listed in §BS4, test first, one commit per lot
- [x] Checks (§0), CHANGELOG entry, TIEN_DO line, merge origin/main, push, PR, subscribe

## Current state (overwrite each handoff)
- Done so far: L1 (SQL+TS+tests), L2 page+charts, L3 Excel; M1 checker found cho=null (fixed); CHANGELOG, TIEN_DO.
- In progress: merge origin/main, kiem_nhanh, push, PR, final checker
- Tests: web vitest 733 xanh, lint, typecheck, build OK. Python RLS test chưa chạy local (không có Postgres server); CI job rls chạy.
- Open problems: —

## Decisions and gotchas (keep short)
- Four other BS sessions run in parallel; obey the shared-file rules in §0.

## Next steps (ordered)
1. Theo dõi CI sau khi push; sửa đỏ.

## Files touched
SQL migration 20261215130000, so_sanh_ky.ts, so-sanh page, BieuDoCot, api/so-sanh route, messages bs4, tests, web.yml.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-15 | Opus | branch planned | |
| 2026-12-15 | Sonnet | BS4 L1–L3 built | |
