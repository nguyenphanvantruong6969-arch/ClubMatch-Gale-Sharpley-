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

## L2 — cc2249d..9dba22e — PASS (0 FIX)

Checked at head `9dba22e` (range includes W2 + W1 merges). Real Postgres 16 started locally (not skipped).

| Check (§2 L2) | Result |
|---|---|
| RLS enabled on all 9 new tables, default deny, 4 verbs each | OK: grants revoked from anon/authenticated first, then column-level grants; every table has select/insert/update(or none by design)/delete policies. |
| Student writes only own rows and only in OPEN; not another student's | OK: registration/preference/medal policies use `my_student_membership`/`owns_registration` + `term_phase = 'OPEN'`; composite FKs `(registration_id, term_id)` stop a row pointing at a different term's phase. |
| Teacher cannot read rankings | OK: registration/preference/medal select = owner, term admin, verified guardian only; staff excluded (test `test_staff_khong_doc_duoc_nguyen_vong_du_gan_va_co_so_dem`). |
| `club_demand` counts only | OK: view yields club_id, chosen (submitted only), capacity; filtered by `club_demand_visible`; no student column. |
| Type lock + capacity/max_groups only up | OK in `guard_club` (type locked rk≥2; DEMAND_REVIEW allows only capacity/max_groups up + description/photo). |
| Phase moves only via `chuyen_giai_doan` | OK: direct admin `UPDATE term SET phase` fails twice over: no column grant, and trigger `guard_term_update` still blocks when the grant is given (tests at `test_authenticated_khong_co_quyen_cot_phase`, `test_trigger_chan_doi_phase_ke_ca_khi_co_quyen_cot`). Function is SECURITY DEFINER, `search_path=''`, executable only by authenticated/service_role, anon refused. |
| Audit rows written | OK: `chuyen_giai_doan` and W3 table changes logged; drafts not logged; other school's admin cannot read them. |
| SQL guards match TS | OK: `test_bang_chuyen_trung_voi_typescript`, `test_ma_loi_guard_cua_sql_co_trong_typescript`. |

Gates run by checker: `pytest tests/test_w2_rls.py tests/test_w3_rls.py tests/test_w1_mau_demo.py` = 696 passed (W2 matrix still green after merge); web lint, typecheck, vitest 7 files / 74 tests green; L1 parity test still 8 passed. `web.yml` now runs both RLS files.

Notes (not blocking):
1. SQL `PRECHECK>OPEN` counts ALL active students of the school as demand per day, while TS `soHocSinhCoHoatDong` is per day. SQL is the stricter (safer) side; L3 should decide which number the PRECHECK screen shows so words and gate agree.
2. SQL returns `warnings: []`; the TS warning `free_du_bao_vuot_phong` (from term 2) has no SQL twin yet. Fine for the first term.
3. Direct admin `UPDATE term SET opens_at/closes_at` is allowed in any phase (only `engine_config` locks from OPEN). Acceptable; confirm in L3 UI.

## L3 — 9dba22e..ce61cfb — PASS (0 FIX)

Checked at head `ce61cfb` (checker session, Sonnet). Real Postgres 16 started by the test harness (no skips).

| Check (§2 L3) | Result |
|---|---|
| Guard failures shown in words | OK: `kiem_tra_chuyen` (dry run) and `chuyen_giai_doan` share one body; page maps each code via `moTaLoi` to vi/en text with params (`ngay_thieu_suc_chua`, `tuyen_chon_chua_duyet`, `cong_mo_chua_du_5_ngay`, ...). `loi_thong_bao.test.ts` scans TS, SQL and Python for codes, so a code without text fails CI. |
| Copy-term copies no student data | OK: `sao_chep_hoc_ky` copies term (name, engine_config), session_day, club, club_staff (only if `can_be_staff`), reserve_group names. No registration, preference, medal, reserve_member. Audit row written; admin-only; name checked unique. |
| SELECTIVE needs approval before OPEN | OK: copied clubs get `approved = (type <> 'SELECTIVE')`, so every copied SELECTIVE club needs fresh approval; PRECHECK guard `tuyen_chon_chua_duyet` blocks OPEN. |
| L2 note 1 (PRECHECK number) | Resolved: the screen shows `soHocSinhActive` (all active students), the same number the SQL gate uses, and the message says "tất cả N học sinh đang học của trường". Words and gate agree. |
| L2 note 3 (dates) | Resolved: L3 migration locks `opens_at/closes_at` from CLOSED. |
| Export auth gate (L1 note 1) | OK: `xuat.py` calls `rpc/term_admin` with the caller's own token; missing config, bad token, Supabase down all refuse (fail closed); Supabase URL from env only (https, or http on localhost); `tests/test_w3_xuat_auth.py` covers it. Route also reads data with the caller's token (RLS). |
| No kiosk file changed | OK: diff touches only `web/**`, `tests/test_w3_*`, docs, CHANGELOG. |

Gates run by checker: `pytest tests/test_w3_rls.py tests/test_w2_rls.py tests/test_w3_xuat_auth.py tests/test_w3_xuat_so_nhap.py` = 735 passed; web `lint`, `typecheck`, `vitest` (12 files / 117 tests), `next build` green; `ruff check web/api tests/test_w3_*.py` clean.

Notes (not blocking):
1. `route.ts` builds the Python function URL from `req.url`; behind a proxy that trusts a spoofed Host header, the caller's own token could go to a host they chose. Only their own token, so low risk; prefer a fixed base URL from env in L4 or later.
2. `sao_chep_hoc_ky` copies `engine_config` as is. Fine while it holds only options; if a seed or STB is ever stored there, strip it on copy (invariant 3: a new term needs a new lottery).
3. Not verified here: sign-in does not exist yet (W2-L2), no live Supabase run, 360 px not measured (lead's manual pass is in the acceptance list).
