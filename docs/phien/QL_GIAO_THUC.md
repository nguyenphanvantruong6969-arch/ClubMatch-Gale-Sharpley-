# QL1 + QL2 protocol (web) — club management after allocation

Follow `_GIAO_THUC_GON.md` size M: one Sonnet coder on `claude/ql1-ql2-quan-ly-clb`, one PR, checker (Sonnet subagent, read-only)
at the end of each item. Order: QL1, commit, QL2, commit. No kiosk change. QL3–QL6 were approved by Truong later (2026-12-23), see section 5.

## 0. Rules that apply to both
- Read-only on allocation. Nothing here may reach `compute_club_priority`, scores, flags, reserves, So nhap export or seat offers
  (CLAUDE.md rule 2). Requests such as "returning members first" are out.
- SQL functions: `security definer set search_path = ''`, `{ok, data, errors}`, revoke then grant, new tables get RLS +
  `app.gan_chan_chi_doc(...)`, writes check `app.chi_doc_dang_bat()` and write `audit_log`. Model: `20261213200000_d6_diem_danh.sql`.
- Error text: `web/messages/{vi,en}.json` as D6/NF2 do. Vietnamese copy uses «bạn» / «học sinh», never «em»; plain short sentences
  without a comma mid-sentence.
- Students and parents see none of this. DESIGN.md + PRODUCT.md: phone 360 px, status never by colour alone, no metric-card wall.
- No ranking of clubs or students: order by "needs a look" first, then name.
- Migrations: never run on the main Neon branch. List them under "Needs Truong".

## 1. QL1 — Club status («Tình hình CLB»), read-only, no new table
- `web/neon/migrations/20261223100000_ql1_tinh_hinh_clb.sql`: `public.tinh_hinh_clb(p_term)`; school admin of the term / platform
  admin only (`term_admin`); any phase from PUBLISHED on, else `sai_giai_doan_cho`.
- Per club: name, session-day label, current members (`app.cho_hien_tai`), number of sessions, last session date, marks by status,
  presence rate = co_mat / all marks (null without marks), rate over the last 3 sessions and over the 3 before (null unless 3 + 3
  sessions exist), number of members with `app.vang_gan_day >= 2`.
- Flags, computed in SQL, constants in one place:
  `lau_chua_diem_danh` = 14+ days since the last session (or since FIRST publication when none; read from audit_log as BS1 does).
  Not raised if the club has no members, the term is ARCHIVED, or today is outside `term_calendar` when one is set;
  count from the calendar start if that is later. `giam` = last-3 rate at least 15 points below the previous 3.
  `nhieu_hoc_sinh_vang` = at least 3 such members AND at least 20 % of members.
- Missing attendance is "chưa điểm danh", never "CLB không hoạt động": we only know nobody recorded it.
- Page `a/[org]/hoc-ky/[term]/tinh-hinh-clb`; follow the `cong-bang` page; each club links to its `diem-danh/[club]`. Link it from where
  `diem-danh` is linked on the term page, and in the command palette if `diem-danh` is there.

## 2. QL2 — Club record across terms («Hồ sơ CLB»)
Today `club` belongs to one term and `sao_chep_hoc_ky` makes unrelated copies.
- `20261223110000_ql2_ho_so_clb.sql`:
  - `club_goc` (id, org_id, name, created_at); `club.goc_id` nullable FK `on delete set null`; unique (term_id, goc_id).
  - Every new club gets its own `club_goc` (trigger, if goc_id is null). A trigger must reject a `goc_id` of another org and any
    direct client change of `goc_id`; only the functions below may set it.
  - `sao_chep_hoc_ky`: take the LATEST definition in the migrations (grep; do not assume W3), copy `goc_id`, change nothing else.
  - Backfill: walk `copied_from` oldest first; link when exactly one club of the same name exists in both source and copy. Anything
    ambiguous gets its own record. Idempotent. Never guess from names between terms not linked by `copied_from`.
  - `noi_ho_so_clb(p_club, p_goc)` / `tach_ho_so_clb(p_club)`: school admin, same org, audited; refuse if that term already has a club
    on the record. Remove a `club_goc` left with no club and no note.
  - `club_ban_giao`: goc_id (cascade), club_id (`on delete set null`), term name snapshot, author_id, three optional texts ≤ 1000
    (`viec_tot`, `kho_khan`, `goi_y`, at least one non-blank), created_at, updated_at. Functions to add, edit, delete: staff of that
    club or school admin; staff edit / delete only their own note.
  - `ho_so_clb(p_club)`: per linked term: name, day, type, capacity, members, sessions, presence rate, survey summary ONLY through the
    existing BS1 threshold (`app.khao_sat_clb_hien` / `khao_sat_gop`); plus the notes. Readers: school admin, and staff
    assigned to a club on that record. No student names or ids in the output. A not-yet-allocated term shows null, not 0.
- Pages: `ho-so-clb/[club]` under both `a/[org]/hoc-ky/[term]/` and `t/[org]/`, one shared component; link/unlink is admin only. Link from
  QL1's rows and from the teacher's club list. The note form says: do not write students' names or private matters.
- Check LT1/LT2 (retention, student deletion) and LT3 (research export): notes must not appear in LT3. State in the PR how long notes
  are kept (default: until a school admin or the author deletes them).

## 3. Tests (write first)
- `tests/test_ql1_tinh_hinh_clb.py`, `tests/test_ql2_ho_so_clb.py` on the `test_d6_diem_danh.py` fixtures: each role allowed / refused (other
  school, other club's teacher, student, parent, anonymous), each flag on both sides of its threshold, empty data, read-only mode,
  copy keeps the link, ambiguous names not linked, cross-org link refused, survey under 5 hidden, idempotent migration.
- `web/tests/ql1_*.test.ts`, `ql2_*.test.ts` for the pure helpers and vi/en key parity.
- Also run every `tests/` file that greps for `sao_chep_hoc_ky`, `gan_chan_chi_doc`, and the CLAUDE.md web checks.

## 4. Done
CLAUDE.md "Done = all five". Do NOT merge: Truong reviews first. Both items in CHANGELOG, TIEN_DO, registry status.

## 5. QL3–QL6 (approved 2026-12-23, built on `claude/px24-luat-thiet-ke`)
Same rules as section 0, except that students see their own officer work, participation record and events. Parents see none of it.
- QL3: only staff write the session log; a future date stores a plan only.
- QL4: one leader, two deputies; officers record today and 7 days back and never override a teacher; drafts need a teacher to send.
- QL5: confirmation stores a snapshot; only confirmed records are printable.
- QL6: staff or school admin propose; only a school admin approves; registration needs an active phase; capacity is enforced.
