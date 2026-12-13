# Branch handoff: claude/sua-f2-danh-tinh-truy-cap

## Feature / goal
Fix batch F2 on the web stack (stacked on `claude/d7-truong-dang-ky`): identity and access hardening S1-S5, S12, B7-B12, I8, A7 nits, A6 backup fixes. One new migration `web/neon/migrations/20261214020000_sua_f2_danh_tinh.sql`; F1 (parallel) owns 20261214010000 (C1/C6/D6 + cron route), not touched here.

## Current state
- Done: migration, vi/en messages, TS (S4 `luuTenMien`, B9 `/api/moi/dung-ma` + `dung_ma.ts`, PA badge, new notification kind), A6 script/workflow/doc, tests, CHANGELOG, TIEN_DO.
- Tests: `tests/test_sua_f2_dinh_danh.py` (59), `tests/test_a6_sao_luu.py`, full RLS matrix list from web.yml (1468 pass before A6 edits), `web/tests/sua_f2.test.ts`; web lint, typecheck, vitest (582), `next build` green; `kiem_nhanh.py --co-so origin/main --so-seed 20` 7/7.
- Open: waiting for CI (kiosk flaky tests test_a13_11_stress, test_a13_12_browser_host, test_giao_dien_tom_tat_ket_qua are known, do not touch).

## Decisions and gotchas
- Old expectations changed on purpose: D5 codes -> `ma_ph_khong_hop_le`; D7 tests need verified email; A7 `test_ten_mien_truong` runs as PA; A6 "profile all rows deleted" is now a failure (rong), partial delete stays a warning.
- Unique index on email_domain is created only if no duplicates exist (else RAISE WARNING).
- `ghi_that_bai_thu` writes nothing while read-only (A6 trigger would raise); the error code is still returned.

## Next steps
1. Fix red CI (max 3 rounds), report to orchestrator.
