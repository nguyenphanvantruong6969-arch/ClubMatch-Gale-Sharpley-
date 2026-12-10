# W3 checker verdicts

## L1 — a35db07..cc2249d — PASS (0 FIX)

Checked at head `cc2249d` (checker session, Sonnet).

| Check (§2 L1) | Result |
|---|---|
| Phase table covers every transition and guard of FA_DAA_VISION §3/§4.2 | OK: 10 phases, forward chain + PRECHECK→SETUP; guards for SETUP→PRECHECK, PRECHECK→OPEN (FREE per day, capacity ≥ students, SELECTIVE approved + challenge, warning only for FREE overflow), OPEN≥5d, DEMAND_REVIEW 48h, ALLOCATED→PUBLISHED, APPEAL 3d. Each has a test in `giai_doan.test.ts`. |
| Medal tests reach all 6 placements; re-derive only while `is_default` | OK: `danhSachCachDat` gives 6 for 3 clubs (24 for 4); test "chạm tới MỌI cách đặt" reaches all by swaps; `doiThuTu` keeps hand-edited medals and does not compact. |
| Parity test compares web export vs kiosk `dk_xuat_so_nhap` on `match_results`, 3 seeds | OK: seeds 1, 7, 42; also compares STB numbers, workbook content, and a different-seed sanity test. Fixture is proven to be kiosk's own `dk_xuat_ban_mau` output. |
| No xlsx writing in TypeScript | OK (guard test in `xuat_so_nhap.test.ts`; no xlsx dependency). |
| No kiosk file changed | OK: diff touches only `web/**`, `tests/test_w3_*`, docs, CHANGELOG. |
| Invariant 7 (no Sổ nhập column change) | OK. |

Gates run by checker: `pytest tests/test_w3_xuat_so_nhap.py` 8 passed; `npm run lint`, `typecheck`, `npm test` (5 files, 55 tests), `npx next build` all green. Bad inputs to `xuat()` ({"dinhDang":1}, wrong types) return `dk_khong_xuat_duoc`, no crash.

RLS matrix: L1 has no SQL, so nothing new to test. `tests/test_w2_rls.py` was NOT run here (no Postgres server in this container, only `psql`); CI job `rls` covers it.

Notes (not blocking):
1. `web/api/so_nhap/xuat.py` has no auth and accepts up to 8 MB: L3 must put the admin gate in front (the file says so). Do not ship before that.
2. `web/api/_dong_co` is generated at build time; the parity test works because it imports kiosk modules from the repo root.
