# Branch handoff: claude/w3-hoc-ky-dang-ky

Status: IN PROGRESS 2026-12-10 (L1-L3 checker PASS; L4 coded, awaiting checker L4 + CI gate). Planned by Opus. Base: `claude/w2-tai-khoan-truong` @ `f3b334a` (W2-L1 under FIX).

## Feature / goal
W3 (web) of `docs/ke_hoach/web/KIEN_TRUC_WEB.md` §5 (term/club/registration), §7.3, §7.4, §10: terms with a phase
state machine, session days, clubs with the teacher setup form (auto type FREE/LIMITED/SELECTIVE), student
registration (rank + medals with all 6 placements), live seat counter, admin progress dashboard, and **export of
the kiosk Sổ nhập** so allocation still runs in the kiosk. Outcome: first real use: register on the web, allocate
with the kiosk. Challenges/quiz = W4; allocation on the web = W5. No kiosk code change.

## Plan (written by Opus; ticked by Sonnet). Size L: lead + coder + checker every lot.

### L1 — pure logic + Sổ nhập export through the kiosk's own code (no DB needed)
- [x] `web/src/lib/hoc_ky/giai_doan.ts`: phases SETUP → PRECHECK → OPEN → CLOSED → DEMAND_REVIEW → ALLOCATED →
      PUBLISHED → APPEAL → MONITORING → ARCHIVED; allowed transitions + guard list per transition (PRECHECK rules
      from `docs/ke_hoach/FA_DAA_VISION.md` §4.2). Pure, table-tested.
- [x] `huy_chuong.ts`: FA_DAA_VISION §6.1 exactly: 3 medals per day, default to the top-3 non-FREE clubs by rank,
      one per club, swap freely, re-derive on reorder only while `is_default`; enumerate the 6 placements.
      Invariant 2 exception (CLAUDE.md): defaults come from rank ONLY here; every placement reachable by the
      student (test mirrors `tests/test_fa_m3_huy_chuong_b.py`).
- [x] `loai_clb.ts`: FA_DAA_VISION §4.1 classification from the 5-question form; type locked from OPEN.
- [x] Export: web builds the kiosk's registration JSON (`dinhDang` 1, the format `dk2_so_nhap.ghi_tu_ban_mau`
      reads) and a Python function `web/api/so_nhap/xuat.py` turns it into `SO_NHAP_CLB.xlsx` with
      `dang_ky_sang_xep.so_nhap_b64_tu_dk` (packaged by W0's `dong_goi_dong_co.py`; add the entry module there).
      ONE source of truth for the Sổ nhập format (`so_nhap.py` docstring); never write xlsx in TypeScript.
- [x] Parity test `tests/test_w3_xuat_so_nhap.py`: fixture JSON (2 days, FREE/LIMITED/SELECTIVE, medals moved by
      hand, scores) → web export → kiosk `import_so_nhap` → `run_pipeline(seed)` gives `match_results` IDENTICAL
      to the kiosk's own `dk_xuat_so_nhap` path on the same JSON (invariant 1 spirit, 3 seeds). Invariant 7: no
      CSV/Sổ nhập column change.

### L2 — schema + RLS (merge W2 after its L1 PASS: needs `organization`, `membership`, `has_role`)
- [x] Migration `<ts>_w3_hoc_ky.sql`: `term, session_day, club, club_staff, reserve_group, reserve_member,
      registration, preference, medal` per KIEN_TRUC §5 (+ `club.setup_answers jsonb`, `term.copied_from`).
- [x] Phase changes only through `chuyen_giai_doan(term_id, to)` (SECURITY DEFINER, pinned search_path): checks
      role + allowed transition + guards, writes `audit_log`. Club `type` immutable from OPEN (trigger);
      `capacity` may only increase in DEMAND_REVIEW (trigger); preferences writable only in OPEN by their owner.
- [x] View `club_demand(club_id, chosen, capacity)`: counts only, no student rows, readable by members of the org.
- [x] Extend W2's RLS matrix: student edits only own registration and only in OPEN; teacher sees own clubs'
      demand, never another student's ranking; cross-org denied; parent read-only of child.

### L3 — admin + teacher screens
- [x] `/a/[org]/hoc-ky`: create term (or copy previous: clubs, staff, reserve groups), session days, phase bar
      with the next action and the guard failures listed in words (PRECHECK screen), Sổ nhập export button.
- [x] Clubs: list, approve SELECTIVE, assign staff, reserve groups (old members / board) by CSV of student codes.
- [x] `/t/[org]`: teacher setup form (5 questions, plain Vietnamese, auto type shown with the reason), own clubs.

### L4 — student registration + progress dashboard
- [x] `/s/[org]`: per day: club tiles (DESIGN.md: initial or photo, one line, type chip, Seat Counter polled every
      15 s from `club_demand`, cached; NO Realtime for students) → choose → Ranking List (drag on handle + visible
      Lên/Xuống, live region) → medals (default shown, swap control reaching all 6 placements, SELECTIVE hint
      text from §6.1) → review → submit; autosave draft; edit until close; deadline shown without red.
- [x] Admin progress: submitted / draft / not started per class (Realtime for admin only), remind button
      (in-app notification; email only within W2's daily cap).
- [x] CHANGELOG, TIEN_DO, registry W3 state, Vietnamese summary.

## Acceptance
Parity test green (web export = kiosk export, 3 seeds); RLS matrix incl. W3 tables green; medal 6-placement test
green; `web.yml` + `tests.yml` green; checker PASS every lot; one manual pass on a 360 px phone by the lead.

## Decisions and gotchas
- No new libraries (W0 + W2 set). Drag-and-drop by hand per DESIGN.md "Ranking List" (no dnd library).
- Invariant 2: priority never reads rank. Medal defaults live only in `huy_chuong.ts` / registration layer.
- Seat counter is aggregate-only and polled (KIEN_TRUC §1.6, Supabase Realtime limit ~200 connections).
- W2 is still in progress (L1 FIX round). L1 of W3 needs none of it. Before L2 and every later lot:
  `git fetch origin claude/w2-tai-khoan-truong claude/w1-trang-gioi-thieu` and merge both (`--no-edit`); keep
  both key sets in `messages/*.json`; renumber migrations so W3's timestamp sorts after W2's. Never rebase/force.
- Algorithm mode (RB-DA default vs FA-DAA layer) stays open (KIEN_TRUC §12 Q6): W3 stores medals and types
  always; the kiosk decides how to use them at allocation.

## Sessions
| Role | Session id | State |
|---|---|---|
| lead | session_01YVAytzZQxB6pf7KojBBW1T | running |
| coder | session_01YVAytzdDuNZyBzuFmSGeyV | retired at context limit after L3 (handoff eb6772d) |
| coder 2 | session_01YVAyu1DYtrjmqU47KVLJFw | created 2026-12-10, takes L4 / FIX L3 |
| checker | session_01YVAytyUbD63dDh1SNqZqj7 | reviewing L3 (L1, L2 PASS) |

## Needs Truong
- [ ] L4: email reminder needs a mail sender (none in repo; W2 has only `email_quota`). Kept in-app only. Also §4.3 vs Seat Counter (above).
- [ ] Q6: which mode the first real term uses (affects only the kiosk run, not W3 code).
- [ ] FA_DAA_VISION §4.3 says students do NOT see demand while registering; the W3 plan (L4 Seat Counter) shows it. L2 follows the plan (members see `club_demand` counts from OPEN). To hide it: one line in `club_demand_visible`. Truong decides.
- [ ] L3: Sổ nhập has no challenge scores until W4 (no score table), so the kiosk drops SELECTIVE choices without a score. Enter those scores in the kiosk, or do W4 first. Default: leave as is.
- [ ] L3: sign-in does not exist yet (W2-L2). Portal pages read the access token from cookie `sb-access-token` (`web/src/lib/auth/phien.ts::layToken`); W2-L2 must change only that function and set the cookie `SameSite=Lax`. Env names in `web/.env.example`: SUPABASE_URL, SUPABASE_ANON_KEY (also needed by the Python function `api/so_nhap/xuat.py`).
- [ ] L2 added columns beyond KIEN_TRUC §5: `club.max_groups`, `term.phase_changed_at`, `term.allocation_done_at` (needed for FREE capacity and the 5-day/48-hour/3-day guards). SELECTIVE "valid challenge" reads `club.setup_answers` until W4 adds `challenge`.

## Current state
- L1, L2, L3 checker PASS. L4 coded and pushed (see Session log); awaiting checker L4 (`REVIEW L4 580dd88..<head>`), then the CI gate.
- Merged W2 (L2 sign-in) and W1 into this branch; `layToken` now reads the `@supabase/ssr` session. Resolved conflicts: CHANGELOG/TIEN_DO/.env.example/globals.css (kept both), messages (both key sets), `/t/[org]/page.tsx` (kept W3 page).
- L4 built: SQL `luu_dang_ky` (atomic, invoker, RLS), `tien_do_dang_ky`, `nhac_dang_ky`; `phieu_dang_ky.ts`; `DangKyForm` (choose -> rank + medals -> review/submit, autosave draft, poll 15 s); `/s/[org]`; `/a/[org]/hoc-ky/[term]/tien-do` (Realtime admin only); report `docs/ke_hoach/BAO_CAO_SOAT_MA_W3_L4.md`.
- Known gaps: no email reminder (repo has no mail sender; Needs Truong); never run against live Supabase; real-phone pass by the lead. Keyboard walk + 200 % zoom + FLIP done (Playwright, scratch page).

## Next steps
0. (L4 done) Checker L4 verdict, then lead runs the CI gate (W3_GIAO_THUC §3): `web.yml` (job `rls` now also runs `tests/test_w3_l4.py`) and `tests.yml` green on the head; then Status DONE + Vietnamese summary.
1. Wait for the checker L3 verdict (`docs/phien/claude__w3-hoc-ky-dang-ky__checker.md`); on FIX do `FIX L3` (max 2 rounds).
2. On `GO L4` (lead): merge origin W1/W2 branches one at a time (`--no-edit`, no rebase), keep both sides of CHANGELOG/TIEN_DO.
3. L4 per Plan: `/s/[org]` student registration (tiles with Seat Counter polled every 15 s from `club_demand`, Ranking List with Lên/Xuống + live
   region, medals via `huy_chuong.ts` reaching all 6 placements, draft autosave, review, submit; no Realtime in student bundle), admin progress dashboard
   (submitted/draft/not started per class; Realtime for admin only), remind button, then CHANGELOG, TIEN_DO, registry W3 state, Vietnamese summary.
4. Reuse: `lib/supabase/rest.ts`, `lib/auth/phien.ts`, `lib/portal/dieu_huong.ts` (flash in URL), `moTaLoi`; every new error code needs vi+en text
   (`tests/loi_thong_bao.test.ts` scans TS, SQL and Python for codes). RLS for registration/preference/medal already exists (L2, 420-case matrix).
5. Before every push: tests for the lot, `ruff`, `tsc`, `eslint`, `next build`, `kiem_nhanh.py --co-so origin/claude/w3-hoc-ky-dang-ky`, soat-ma report
   `docs/ke_hoach/BAO_CAO_SOAT_MA_W3_L<n>.md` with mutation checks, CHANGELOG + TIEN_DO.

## Files touched (W3 so far)
- Pure logic: `web/src/lib/hoc_ky/{giai_doan,huy_chuong,loai_clb,xuat_so_nhap,du_lieu,loi}.ts`; `web/src/lib/{supabase/rest,auth/phien,portal/dieu_huong}.ts`.
- SQL: `web/supabase/migrations/20261210130000_w3_hoc_ky.sql`, `20261210140000_w3_l3_giai_doan_sao_chep.sql`.
- Python: `web/api/so_nhap/xuat.py`; `web/scripts/dong_goi_dong_co.py` (DIEM_VAO_THEM); `web/vercel.json`.
- UI: `web/src/components/hoc_ky/*`, `web/src/app/[locale]/{a,t}/...`, `web/src/app/api/hoc-ky/[term]/so-nhap/route.ts`, `web/messages/*.json` (`hocKy`), CSS in `globals.css`.
- Tests: `web/tests/*.test.ts` (117), `tests/test_w3_xuat_so_nhap.py`, `tests/test_w3_rls.py`, `tests/test_w3_xuat_auth.py`; `.github/workflows/web.yml` (rls job runs W3 file).
- Reports: `docs/ke_hoach/BAO_CAO_SOAT_MA_W3_L{1,2,3}.md`.

## Session log (append only)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-10 | Opus | Plan L1–L4, protocol | size L, base W2 @ f3b334a |
| 2026-12-10 | Sonnet (lead) | Status + Sessions table, create coder/checker | L2 blocked until W2-L1 checker PASS |
| 2026-12-10 | Sonnet (coder) | L1, L2, L3 built, soat-ma reports, pushed (head ce61cfb) | context limit reached; new coder session continues |
| 2026-12-10 | Sonnet (coder 2, user-directed) | Merged W2/W1; layToken -> ssr session; L4 built, soat-ma report, docs | checker L3 verdict (PASS) was written by a separate checker session at 580dd88 |
