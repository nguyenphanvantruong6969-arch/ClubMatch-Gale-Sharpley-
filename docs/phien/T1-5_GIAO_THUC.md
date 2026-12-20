# T1-5 — "Cơ hội thứ hai" = BS2 round 2 with a new scope `doi_clb` (web only)

Approved by Truong 2026-12-20 ("Duyệt theo mặc định"): decisions 1–9 in `docs/kien_truc_10x/08_PHAN_BIEN_CO_HOI_THU_HAI.md` §5.
Decision 10 (research report) is open: write no report text.

## Correction (Opus, 2026-12-20)
The review (08) and the first draft of this protocol said only the kiosk has a round 2. Wrong: **BS2 (PR #107, on main)** already runs a web
round 2 on residual seats with the locked seed, same scores and STB, preview → publish, `placement_change.ly_do='vong_2'`, and table
`round2_window.pham_vi` constrained to `'chua_co_cho'` (`web/neon/migrations/20261215110000_bs2_vong_2.sql:41`). So T1-5 **extends BS2**
with a second scope `doi_clb`; it builds no parallel tables, engine or pages. One rule for post-allocation seats on the web.

## Invariants
- Main results byte-identical (`kiem_nhanh --co-so origin/main --so-seed 20`). BS2 scope `chua_co_cho` behaves exactly as today
  (every existing `tests/test_bs2_*.py` passes unchanged). Kiosk `fa_vong_2` untouched (control mode).
- Never read `khao_sat_tuan3` in this feature.
- Priority = the same frozen key BS2 already uses; nothing new, nothing from rank or past outcomes (CLAUDE.md rule 2).
- No current holder displaced; only residual seats. Default off (scope must be chosen explicitly by admin).
- `{ok,data,errors}`; SQL error codes + vi/en messages; `python tao_i18n_js.py` if kiosk messages touched (they should not be).

## Lots (one commit each, prefix `T1-5-L<n>: `; test first in every lot)
**L0 — Verify, no code (write findings in the handoff "Decisions").**
  a. Main-round Selective rule in the web engine (`web/api/phan_bo/chay.py` → engine): are untested applicants admitted to a Selective
     club (tier 2 of `compute_club_priority`) and are tested-below-`diem_san` excluded? T1-5 must use **exactly the main-round rule**
     (consistency beats the review's stricter proposal). If the main round admits untested students, record it under "Needs Truong"
     as a pre-existing question; do not change the main round.
  b. `app.vong2_chi_tieu` subtracts holders + open C6 offers but **not B6 holds** (`moi_cho_trong` in `sua_f1_xep_cho_ngoi.sql:286–335`),
     and does not close clubs that have C6-eligible waitlisters. Confirm with a failing test; it is the waitlist-jump bug (08, #3).
**L1 — Residual seats fixed for scope `doi_clb` only.** New `app.vong2_chi_tieu_doi(p_term)` (or a parameter defaulting to today's
  behaviour): also subtract B6 holds; return 0 for a club with any C6-eligible waitlister (same predicate as `moi_cho_trong`).
  Do not change `chua_co_cho` numbers (rule 1). Note in PR whether `chua_co_cho` should get the same fix → "Needs Truong".
**L2 — Scope, window, eligibility (migration `2026122xxxxxxx_t15_doi_clb.sql`).**
  - `round2_window.pham_vi` check → `in ('chua_co_cho','doi_clb')`; one open window per term at a time.
  - `mo_vong_2(..., p_pham_vi default 'chua_co_cho')`: `doi_clb` may open only when phase = MONITORING, between publication +14 and
    +18 days (closing by +18 keeps BS1, which opens at +21, clean). Use the same publication timestamp BS1 uses.
  - `app.vong2_du_dieu_kien` for `doi_clb`: active student with a current seat that day; not already moved by `doi_clb` this term;
    D6-released students (last change `ly_do='vang'`) only when `round2_window.cho_vang` (new, default false) is true; unassigned
    students stay with `chua_co_cho`.
  - `placement_change.ly_do` += `'co_hoi_2'` (keep all old values).
  - Columns `tran_roi_clb integer null` (per-club outflow cap) on the window; guard `min_members`.
**L3 — Engine.** Reuse the BS2 engine path; input = requesters with their ordered lists (uncapped, only clubs open in L1) and residual
  seats; student-proposing Gale–Shapley; reserves two-pass as main round; FREE clubs: everyone gets it. Outflow cap / `min_members`
  guard rejects that student's move (deterministic: process by STB), and the admin preview labels when a guard fired.
  Admin label: "Ổn định trên phần chỗ dư, với điều kiện không ai đang giữ chỗ bị đẩy ra".
**L4 — Publish.** `cong_bo_vong_2` for `doi_clb`, one transaction, lock order as F1 (membership rows, then clubs by id):
  re-check input fingerprint (`dau_van_tay_vong2`) else `du_lieu_da_doi`; insert `placement_change` (`co_hoi_2`) for the new club;
  remove mover from every waitlist of the term and cancel open offers (`trang_thai='huy'`); then `app.moi_cho_trong` for each vacated
  club. Close the null-rank hole: a mover never receives a later C6 offer. audit_log; notify student, old teacher, new teacher, parent (D5).
**L5 — Web UI.** Reuse `/s/[org]/vong-2` with scope-specific copy: student sees open clubs (no counts), ordered list, binding submit,
  rule sentence "Danh sách chờ được trước, sau đó theo ưu tiên sẵn có của CLB". Admin vòng 2 page: scope selector, `cho_vang`, outflow
  cap, preview with label, publish. vi + en.
**L6 — Close-out.** Related tests, `kiem_nhanh`, web lint/typecheck/test/build, CHANGELOG (T1-5), TIEN_DO line, PR (Before/After,
  "Defaults I chose", "Needs Truong"), subscribe. Do not merge. Migration on a Neon test branch or local Postgres only.

## Tests (new file `tests/test_t15_doi_clb.py`, add to the `rls` job in `.github/workflows/web.yml`; plus vitest)
survey rows changed → identical output · `chua_co_cho` outputs unchanged · no non-mover's seat changes · no club opened while a
C6-eligible waitlister exists · B6-held seat never given away · Selective rule identical to main round · reserves respected ·
no blocking pair among requesters on residual seats · ≥200 random small markets: permuting/truncating a list never helps ·
window outside +14..+18 or wrong phase rejected · second `doi_clb` move per term rejected · concurrent publish vs `tra_loi_loi_moi`
(two connections): capacity never exceeded, no deadlock · mover gets no later offer · RLS: student cannot read others' lists.
Re-run: tests/test_bs2_*.py, test_c6_*.py, test_sua_f1_c6.py, test_sua_f1_c1.py, test_d6_diem_danh.py, test_bs1_khao_sat.py.
