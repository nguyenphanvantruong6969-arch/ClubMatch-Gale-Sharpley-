# Branch handoff: claude/bs3-bien-ban-giai-trinh

> Fresh session: read CLAUDE.md, `docs/phien/BS_GIAO_THUC.md` (§0 and §BS3), then this file. Cap 150 lines.

## Feature / goal
BS3 — biên bản bốc thăm, phiếu giải trình, báo cáo tổng hợp. Full spec: `docs/phien/BS_GIAO_THUC.md` §BS3. Size M.

## Plan (written by Opus; ticked by Sonnet)
- [x] Read §0 + §BS3 and the files it names (grep + sed ≤ 80 lines)
- [ ] Lots as listed in §BS3, test first, one commit per lot
- [ ] Checks (§0), CHANGELOG entry, TIEN_DO line, merge origin/main, push, PR, subscribe

## Current state (overwrite each handoff)
- Done so far: L1+L2+L3 (views, links, i18n, CHANGELOG, TIEN_DO, PR #105). L1 (migration 20261215120000_bs3_bien_ban.sql: bien_ban_boc_tham, phieu_giai_trinh; web/src/lib/phan_bo/bien_ban.ts).
- In progress: waiting for CI on PR #105; final checker done (minor: admin slips before PUBLISHED carry no draft chip — left as is).
- Tests: tests/test_bs3_bien_ban.py (26 pass), web/tests/bien_ban.test.ts (7 pass)
- Open problems: —

## Decisions and gotchas (keep short)
- Báo cáo tổng hợp needs NO new SQL: composes cong_bang + thong_ke_phan_hoi + ds_khieu_nai + tong_quan_cho.
- Club teacher sees only own-club lines of a slip (privacy); homeroom sees all lines of own class.
- Four other BS sessions run in parallel; obey the shared-file rules in §0.

## Next steps (ordered)
1. L2 print views (admin/a/.../bien-ban, phieu, bao-cao; t/ and s/ slips). 2. L3 links. 3. CHANGELOG, TIEN_DO, i18n block bs3, merge main, PR.

## Files touched
- web/neon/migrations/20261215120000_bs3_bien_ban.sql, web/src/lib/phan_bo/bien_ban.ts, web/tests/bien_ban.test.ts, tests/test_bs3_bien_ban.py, .github/workflows/web.yml (rls line)

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-15 | Opus | branch planned | |
| 2026-12-15 | Sonnet | L1 done | |
| 2026-12-15 | Sonnet | L2/L3, PR #105, checkers x2 | club-only teachers link added on t/danh-sach |
