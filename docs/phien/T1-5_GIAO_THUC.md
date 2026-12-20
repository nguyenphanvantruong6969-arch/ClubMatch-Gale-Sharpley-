# T1-5 — "Cơ hội thứ hai" (residual-seat switch round), web only

Approved by Truong 2026-12-20 ("Duyệt theo mặc định"). Spec: `docs/kien_truc_10x/08_PHAN_BIEN_CO_HOI_THU_HAI.md` §2, §5
(decisions 1–9 = the defaults listed there; decision 10, research report, stays open — do not write report text).
Size M → coder starts its own checker at the end (CLAUDE.md rule 7). Test first.

## Invariants (non-negotiable)
- Main allocation results byte-identical (`kiem_nhanh.py --co-so origin/main --so-seed 20`). Kiosk `fa_vong_2` untouched (control mode).
- Never read `public.khao_sat_tuan3` anywhere in this feature. Test: changing survey rows changes nothing.
- Priority = the club's existing frozen key; no new input, nothing from preference rank or past outcomes (CLAUDE.md rule 2).
  Selective: only students tested at the club with score ≥ `diem_san`/`pass_mark` (untested = ineligible), key (−score, −medal, STB).
  Limited: (−medal, STB). FREE: everyone who asks gets it. Soft reserves: two-pass as in `rbda_priority_pipeline.py`.
  STB = `term_lottery` seed of the term (never a new seed).
- No current holder is displaced. Only residual seats are allocated.
- New behaviour is off by default (admin toggle per term, default false) — rule 1.
- Errors `{ok,data,errors}`; message keys in i18n (web messages vi/en; SQL error codes via an `app.loi_t15` helper like `app.loi_c6`).

## Data model (one migration `web/neon/migrations/2026122xxxxxxx_t15_co_hoi_2.sql`)
- `term` setting: `co_hoi_2_bat boolean default false` (or a settings row — follow how C6/D6 store toggles).
- Table `co_hoi_2_don` (term_id, membership_id, clubs uuid[] ordered, created_at); RLS: student sees own, admin sees term; one row
  per (term, membership); editable only inside the window; binding after close.
- Table `co_hoi_2_lan` (term_id unique, input_hash, result_hash, stats jsonb, created_by, created_at): idempotency — second run rejected.
- `placement_change.ly_do` check += `'co_hoi_2'` (drop/re-add constraint as D6 did, keep old values).
- Window: publication + 14 days → + 18 days (same computation style as BS1 `cong_bo`).
- Eligibility: active membership in the term; unassigned students included; D6-released (`ly_do='vang'` last change) only when a
  second toggle `co_hoi_2_cho_vang` (default false) is on. One accepted move per term.

## Algorithm (pure Python, stdlib only: `web/api/phan_bo/co_hoi_2.py` or a root module if the kiosk may reuse it)
1. Residual seats per club per day = capacity − current holders − open C6 offers (`seat_offer` trang_thai='cho') − B6-held seats
   (reuse the exact rule of `app.moi_cho_trong` in `sua_f1_xep_cho_ngoi.sql:286–335`).
2. A club with any C6-eligible waitlisted student (same predicate as `moi_cho_trong`) is closed for this round.
3. Student-proposing Gale–Shapley over residual seats among requesters, with the frozen key above; uncapped ordered lists.
4. Outflow guards: per-club outflow cap (default = admin-set, null = none) and block a move that takes the old club below
   `min_members`. Implement as a rejection of that student's move (document that this guard may cost stability; label it).
5. Output: list of (membership, from_club|null, to_club, day) + stats. Label on admin screen:
   "Ổn định trên phần chỗ dư, với điều kiện không ai đang giữ chỗ bị đẩy ra" (and note if guards fired).

## Apply (SQL, one transaction, SECURITY DEFINER `public.ap_dung_co_hoi_2(p_term, p_ket_qua jsonb, p_input_hash text)`)
- Only phase MONITORING, not read-only mode, toggle on, window closed, no prior `co_hoi_2_lan` row.
- Lock order exactly as F1 (membership rows first, then clubs ordered by id) — avoids deadlock with `tra_loi_loi_moi`.
- Recompute input hash under lock; if it differs from `p_input_hash` → error `du_lieu_da_doi` (admin re-previews).
- For each move: insert `placement_change` (ly_do `co_hoi_2`); remove mover from every waitlist of the term; cancel their open
  offers (`trang_thai='huy'`); after all moves call `app.moi_cho_trong` for every vacated club.
- Fix the null-rank hole: a mover must never receive a later C6 offer (test it).
- audit_log entries; notify old teacher, new teacher, student, linked parent (D5) via existing notification helpers.
- Admin flow: preview (no writes) → confirm (apply). Undo = compensating rows only (append-only tables).

## UI (web)
- Student: "Xin đổi CLB" page inside the window: open clubs only (no counts), drag/ordered list, one-sentence rule
  "Danh sách chờ được trước, sau đó theo ưu tiên sẵn có của CLB", submit = binding, receipt.
- Admin: toggle(s), outflow cap, preview table, label, confirm. Teacher: notification only.
- vi + en messages; run the i18n checks.

## Tests (write first)
Python/Postgres (`tests/test_t15_co_hoi_2.py`, add to the `rls` job in `.github/workflows/web.yml`):
- survey rows changed → identical output; no non-mover's placement changes; no club opened while a C6-eligible waitlister exists;
  no untested/below-floor student in Selective; reserve counts respected; no blocking pair among requesters on residual seats;
  random small markets (≥200 seeds): permuting/truncating a list never helps; second run rejected; wrong phase/toggle off rejected;
  concurrent test with `tra_loi_loi_moi` (two connections): capacity never exceeded, no deadlock; mover gets no later offer;
  RLS: student cannot read others' `co_hoi_2_don`.
Web vitest: form normalisation, window display, admin preview rendering.
Related existing tests to re-run: test_c6_danh_sach_cho.py, test_c6_bao_loi.py, test_sua_f1_c6.py, test_sua_f1_c1.py,
test_d6_diem_danh.py, test_bs1_khao_sat.py, plus web `npm test`.

## Done
CLAUDE.md "Done" (5 items). CHANGELOG entry (T1-5). TIEN_DO line. Migration applied on a Neon **test branch** only, never main.
PR body: Before/After, "Defaults I chose", "Needs Truong" (decision 10; applying the migration on main). Do not merge.
