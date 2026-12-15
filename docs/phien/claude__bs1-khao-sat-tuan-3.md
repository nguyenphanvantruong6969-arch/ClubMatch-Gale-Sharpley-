# Branch handoff: claude/bs1-khao-sat-tuan-3

> Fresh session: read CLAUDE.md, `docs/phien/BS_GIAO_THUC.md` (§0 and §BS1), then this file. Cap 150 lines.

## Feature / goal
BS1 — khảo sát tuần 3 sau khi vào CLB. Full spec: `docs/phien/BS_GIAO_THUC.md` §BS1. Size M.

## Plan (written by Opus; ticked by Sonnet)
- [ ] Read §0 + §BS1 and the files it names (grep + sed ≤ 80 lines)
- [ ] Lots as listed in §BS1, test first, one commit per lot
- [ ] Checks (§0), CHANGELOG entry, TIEN_DO line, merge origin/main, push, PR, subscribe

## Current state (overwrite each handoff)
- Done so far: L1 (migration `20261215100000_bs1_khao_sat_tuan3.sql` + `tests/test_bs1_khao_sat.py`, 71 passed; test_w2/w3/b2/c2/c3 still green).
- In progress: milestone-1 checker, then L2 (student form + to-do + bell label).
- Tests: `PATH=$PATH:/usr/lib/postgresql/16/bin python3 -m pytest -q tests/test_bs1_khao_sat.py` (local Postgres works).
- Open problems: none.

## Decisions and gotchas (keep short)
- Four other BS sessions run in parallel; obey the shared-file rules in §0.
- No `published_at` column exists: window start = first audit_log row (`chuyen_giai_doan`, after.phase=PUBLISHED) via `app.khao_sat_cua_so`; no row => `chua_cong_bo`. Window: +21d open, +35d close.
- One row per (term, student, club); club = current seat (`app.cho_hien_tai`, includes C6 changes).
- Comments are never returned by any read function (only counted). Per-club stats use complementary suppression (hidden total 1..4 => also hide smallest visible club).
- `thong_bao_cua_toi` re-created with one extra line `perform app.tao_nhac_khao_sat`.

## Next steps (ordered)
1. Checker M1 -> fix findings. 2. L2: web/src/lib/phan_bo/khao_sat.ts, form page /s/[org]/khao-sat, to-do + bell label (messages block `bs1`, errors khao_sat_chua_mo/da_dong). 3. L3 admin aggregate. 4. CHANGELOG, TIEN_DO, workflow line, merge main, PR.

## Files touched
- web/neon/migrations/20261215100000_bs1_khao_sat_tuan3.sql; tests/test_bs1_khao_sat.py

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-15 | Opus | branch planned | |
| 2026-12-15 | Sonnet | L1 schema+RLS+tests | |
