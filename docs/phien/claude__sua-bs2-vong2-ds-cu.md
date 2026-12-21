# Branch handoff: claude/sua-bs2-vong2-ds-cu

## Feature / goal
SUA-BS2: fix two BS2 (round 2) bugs Truong approved on 2026-12-21. (V1) a student who sent a round-2 list and then became
ineligible (accepted a C6 waitlist offer) still had the list fed to the engine: it took a free seat, chonDongGhi dropped it, and a
lower-ranked eligible student stayed unplaced. (V2) cong_bo_vong_2 lock order could deadlock with tra_loi_loi_moi.

## Plan
- [x] Migration 20261221070000_sua_bs2_vong2_ds_du_dieu_kien.sql: vong2_dau_vao + dau_van_tay_vong2 join app.vong2_du_dieu_kien.
- [x] cong_bo_vong_2: advisory lock (het_han_loi_moi key) -> term -> window -> membership (id, no key update) -> club (id) -> fingerprint.
- [x] dungNguonVong2 filters preferences by du_dieu_kien.
- [x] tests/test_sua_bs2_vong2.py (rls job), web/tests/vong2_dau_vao.test.ts.

## Current state
- Done; PR open into main. Build only: Truong merges and runs the migration on Neon.
- Tests: tests/test_bs2_*.py, tests/test_sua_f3_khoa_va_thu.py, tests/test_sua_f1_c6.py, tests/test_c6_danh_sach_cho.py,
  tests/test_bm2_quet_definer.py, tests/test_sua_bs2_vong2.py green on local Postgres 16.

## Decisions and gotchas
- Stale round2_preference rows are NOT deleted (student still sees what they sent); they are only filtered out of engine input.
- Advisory lock is taken before kiem_tra_vong2 (before the auth check) so the order matches tra_loi_loi_moi; it holds nothing else.
- Draft PR #131 (T1-5) redefines the same functions in 20261221090000_t15_doi_clb.sql: it must merge main after this PR and carry V1 + V2.

## Next steps
1. CI green -> report to Truong.

## Files touched
- web/neon/migrations/20261221070000_sua_bs2_vong2_ds_du_dieu_kien.sql: the fix.
- web/src/lib/phan_bo/vong2_dau_vao.ts: second-layer filter.
- tests/test_sua_bs2_vong2.py, web/tests/vong2_dau_vao.test.ts, .github/workflows/web.yml: tests.
- CHANGELOG.md, docs/ke_hoach/TIEN_DO.md: records.

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-21 | Opus | V1 + V2 + tests; old code: 4/5 new tests red (deadlock reproduced) | PG16 only, not Neon PG18 |
