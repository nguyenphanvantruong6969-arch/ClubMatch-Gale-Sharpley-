# Branch handoff: claude/sua-f3-khoa-va-gioi-han-thu

## Feature / goal
SUA-F3 (web, after F1/F2; Truong approved 2026-12-14 in main chat). Two fixes in one functions-only migration
`web/neon/migrations/20261214030000_sua_f3_khoa_va_gioi_han_thu.sql`:
K1 lock clash: student actions (tra_loi_loi_moi, tra_cho, tra_cho_do_vang) sweep expired offers first, then lock membership and clubs.
K2 attempt limit: failures counted in 10-minute blocks; check sums the last hour -> max 5 wrong tries in any 60 minutes.

## Plan
- [x] Failing tests first (tests/test_sua_f3_khoa_va_thu.py): K1 deadlock reproduced (40P01), K2 6th try passed.
- [x] Migration; both tests green; related tests green (283).
- [x] CHANGELOG, TIEN_DO, web.yml RLS matrix.
- [ ] PR + CI green. Build only: no merge, no Neon migration (Truong's rule 2026-12-13).

## Current state
- Done: all code + tests. Related: test_a7, c6, d2, d5, d6, fa_gap2, sua_f1_c6, sua_f2, sua_f3, c0/c1_neon pass locally.
- Open: CI.

## Decisions and gotchas
- het_han_loi_moi takes pg_advisory_xact_lock per term, then locks clubs of expired offers by id, then updates seat_offer.
  Lock order: [sweep advisory] -> membership -> club (by id) -> seat_offer. Every caller sweeps while holding no row locks.
- K2 window: blocks with start >= current block start - 60 min (covers up to ~70 min; conservative).
- Old test test_cua_so_mot_gio_that_bai_cu_khong_tinh: stale row moved to 80 min ago (new window definition).

## Files touched
- web/neon/migrations/20261214030000_sua_f3_khoa_va_gioi_han_thu.sql: K1 + K2
- tests/test_sua_f3_khoa_va_thu.py: 2 tests
- tests/test_sua_f2_dinh_danh.py: stale-row time for new window
- .github/workflows/web.yml, CHANGELOG.md, docs/ke_hoach/TIEN_DO.md

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-14 | Opus | K1 + K2, tests, docs | build only |
