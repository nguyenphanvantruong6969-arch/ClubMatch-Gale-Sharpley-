# Branch handoff: claude/t1-5-co-hoi-thu-hai

> Read CLAUDE.md, then this file, then `docs/phien/T1-5_GIAO_THUC.md`.

## Feature / goal
T1-5 "Cơ hội thứ hai": extend BS2 web round 2 with scope `doi_clb` (switch on residual seats, waitlist first, frozen priority),
admin-opened in MONITORING at publication +14..+18 days. Approved by Truong 2026-12-20. Spec: `docs/phien/T1-5_GIAO_THUC.md`.
Run as a Duet: `docs/phien/T1-5_PROMPT_1_WRITER.md` + `docs/phien/T1-5_PROMPT_2_CHECKER.md`.

## Plan (written by Opus; ticked by the writer)
- [x] L0 verify (Selective rule in main round; BS2 residual vs B6 holds / waitlisters)
- [x] L1 residual seats for `doi_clb`
- [x] L2 scope, window, eligibility, ly_do, guards (migration)
- [x] L3 engine reuse + guards + label
- [x] L4 publish transaction, waitlist cleanup, no later offers
- [x] L5 web UI (vong-2 page, admin)
- [x] L6 checks, CHANGELOG, TIEN_DO, PR, subscribe

## Current state (overwrite each handoff)
- Done: L0–L6. Checks: kiem_nhanh `--so-seed 20` 7/7; Python: CI `rls` list + bs2_dong_co + c6_bao_loi + t15_dong_co 2223 passed;
  web lint, typecheck, vitest 765 + 12, `next build` OK. CHANGELOG + TIEN_DO written. PR opened as draft (see PR body).
- In progress: waiting for CI; then mark ready and report.
- Open problems: see PR "Needs Truong" (migration on main Neon BEFORE merge; decision 10; BS2 `chua_co_cho` same residual fix?;
  no independent checker / no Playwright run; pre-existing D6 race K2).

## Decisions and gotchas (keep short)
- No survey gate; never read `khao_sat_tuan3`.
- Residual = capacity − holders − open C6 offers − B6 holds; clubs with C6-eligible waitlisters closed.
- No tenure/daily-DA variant (would touch invariant rule 2) — rejected by Truong's default.
- Kiosk `fa_vong_2` stays STB-only and untouched (control mode).
- Build on BS2 (`20261215110000_bs2_vong_2.sql`), no parallel tables/engine/pages.
- Checker: `create_session` is not available to the writer session, so (Truong's fallback) the writer does the checker pass itself
  at the end of each lot, using 08 §1–2 as the checklist, and writes findings in `claude__t1-5-co-hoi-thu-hai__checker.md`.

### L0 findings (read-only, 2026-12-20)
- a. Selective rule, main round: the web engine (`web/api/phan_bo/chay.py:29`, `LUAT_BAT = ("fa_daa", "wharton")`) runs FA-DAA, which
  removes a TUYEN_CHON club from a student's list when the student has no score (NOT_ATTEMPTED) or is below `diem_san` (BELOW_PASS)
  before DA (`fa_daa.py:371-385`). `rbda_priority_pipeline.py:189` (tier 2 = STB only) applies only when `fa_daa` is off (kiosk control
  modes). So the web main round admits NO untested / below-floor student to a Selective club. T1-5 runs the same engine path, so the rule
  is identical. Nothing for Truong here.
- b. `app.vong2_chi_tieu` (`bs2_vong_2.sql:118-131`) = capacity − holders − open C6 offers. It ignores the B6 hold (`moi_cho_trong`
  stops when the first eligible waitlister is `vuong`, `sua_f1_xep_cho_ngoi.sql:328`, leaving that seat empty on purpose) and does not
  close a club that has C6-eligible waitlisters, so round 2 can hand the held seat to someone else (08 #3). Shown by
  `test_t15_doi_clb.py::test_l0_chua_co_cho_dem_cho_dang_giu_cho_w1` (documents today's `chua_co_cho` numbers, unchanged by rule 1).
  Same bug exists for BS2 `chua_co_cho` → "Needs Truong".
- c. Null-rank hole (08 #6): C6 eligibility is `coalesce(h.rank, 1000000) > line rank` (`sua_f1…sql:324`). T1-5 closes it by excluding
  every `co_hoi_2` mover of the term from C6 candidates (one shared predicate used by `moi_cho_trong` and by the `doi_clb` closing rule).
- d. `round2_window` has PK `term_id` (one row per term). A `doi_clb` window after a published `chua_co_cho` one needs a second row:
  PK becomes `(term_id, pham_vi)`, a partial unique index keeps one OPEN (`mo`) window per term, and every BS2 function that read the
  window or `round2_preference` by term alone gets a `pham_vi = 'chua_co_cho'` filter (same outputs).
- e. The web export (`dungBanMau`) passes neither `min_members` nor reserve groups to the engine: no FA-5 club closing and no soft
  reserves in the web main round. `doi_clb` reuses the same path, so "reserves as main round" = none; the `min_members` guard is ours (L3).
- f. Publication timestamp = `app.khao_sat_cua_so(term).cong_bo` (first PUBLISHED in `audit_log`); it reads only `audit_log`.

## Next steps (ordered)
1. CI green -> mark PR ready -> report to Truong. Do not merge; do not run the migration on main Neon.

## Files touched
- docs/phien/T1-5_GIAO_THUC.md: protocol
- docs/kien_truc_10x/08_PHAN_BIEN_CO_HOI_THU_HAI.md: approved review/spec
- web/neon/migrations/20261221090000_t15_doi_clb.sql: all SQL (L1–L4)
- web/src/lib/phan_bo/{vong2,vong2_dau_vao,chay_vong2}.ts, web/src/components/vong2/{FormVong2,AdminDoiClb}.tsx, student/admin vòng 2
  pages + actions, phan-bo and ket-qua pages, notifications page, thong_bao/du_lieu.ts, danh_sach_cho.ts, DanhSachCho.tsx, messages
- tests/test_t15_doi_clb.py, tests/test_t15_dong_thoi.py, tests/test_t15_dong_co.py, web/tests/t15_doi_clb.test.ts, .github/workflows/web.yml

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-20 | Opus | Branch, protocol, handoff | Truong approved defaults 1–9; 10 open |
| 2026-12-20 | Opus | Rewrote protocol onto BS2; Duet prompts | Truong: plan only, Duet codes |
| 2026-12-20 | writer | L0 findings, L1 residual seats | checker pass done by writer (no create_session) |
| 2026-12-20 | writer | L2 scope, window, eligibility, student lists | test ids q1..q6 (h1 is taken by B1 tests) |
| 2026-12-20 | writer | L3 engine path, guards, SQL re-checks | guard = after engine, by STB; label in L5 |
| 2026-12-20 | writer | L4 publish, offers cancelled, movers out of C6, concurrency | publish also refused once BS1 survey opens (+21 d) |
| 2026-12-20 | writer | L5 student + admin UI, notifications, messages | no Playwright run (no auth backend locally) |
| 2026-12-20 | writer | L6 checks, CHANGELOG, TIEN_DO, PR | removed unused app.vong2_dk |

## Sessions
| Role | Session id | Started |
|---|---|---|
| Writer | session_01YVAyu3CN1kmxUV7J7GMW2G | 2026-12-20 16:07 UTC |
| Checker | none: create_session not available; writer runs the checker pass (Truong's fallback) | |
