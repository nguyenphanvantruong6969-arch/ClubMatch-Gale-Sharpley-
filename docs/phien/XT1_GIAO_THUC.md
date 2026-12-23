# XT1 protocol (web): club preview before registration opens

Follow `_GIAO_THUC_GON.md` size M: one Sonnet coder on `claude/xt1-xem-truoc-clb`, one PR, checker (Sonnet subagent, read-only) at
the 2 milestones below. No kiosk change. Truong, 2026-12-23: chose this item from the feature list («ok mở phiên sonnet làm»).

## 0. Goal and facts found in the code
Students see no club until phase OPEN; then the dialog shows only description, room capacity and challenge time. XT1 lets them read
about clubs earlier and mark the ones they care about.
- `phase_rank`: SETUP = 0, PRECHECK = 1, OPEN = 2. Students read `term` and `club` only from rank 2 (`term_readable`, `club_select`).
  **Do not widen `term_readable` or `club_select`**: many policies depend on them. Preview data goes through a narrow function.
- `guard_club` locks most `club` columns from OPEN. Put the new texts in their own table, not in `club` or `setup_answers`.
- `description` already exists (max 500) and is what `ChiTietClb.tsx` shows. Check whether any screen lets staff edit it; if not, include it.

## 1. Rules
- Marks are private to the student: no teacher, admin or parent view, no counts, no analytics property, no export (LT3 included).
  They never reach priority, scores, flags, preferences, medals or So nhap (CLAUDE.md rule 2). Marking never preselects or ranks a club.
- No admission-chance estimate, popularity number or "recommended for you" anywhere in the preview.
- SQL functions: `security definer set search_path = ''`, `{ok, data, errors}`, revoke then grant. New tables: RLS +
  `app.gan_chan_chi_doc(...)`. Staff/admin writes go to `audit_log`; marks do NOT (that would expose them). Model: `20261223110000_ql2_ho_so_clb.sql`.
- Copy: «bạn» / «học sinh», never «em»; plain sentences with no comma in the middle; never the character U+00B7. DESIGN.md section 8.
- Default is the old behaviour: preview is off for a term until a school admin turns it on.

## 2. Lot 1 (must ship): SQL + tests → MILESTONE 1
Migration, timestamp after `20261224130000`:
- `club_gioi_thieu`: club_id PK (cascade), `buoi_thuong_lam`, `can_chuan_bi`, `nguoi_phu_trach` (optional texts, max 500 / 300 / 100),
  updated_by, updated_at. Written by the club's staff or a school admin, any phase before ARCHIVED.
- Preview switch per term (own table or column, your choice): school admin only, audited, can be turned off again.
- `club_quan_tam` (membership_id, club_id, both cascade): a student adds or removes only their own marks, on approved clubs of their
  school's term, while the preview is on in PRECHECK or the term is OPEN.
- `xem_truoc_clb(p_org)`: for active students of that org. Returns the newest term that is in PRECHECK with preview on, or OPEN; its days, its
  APPROVED clubs with safe fields only (name, type, description, capacity, room capacity, the three texts) and the caller's own marks.
  Never `setup_answers`, staff ids, demand counts or unapproved clubs.
- Term copy: take the LATEST `sao_chep_hoc_ky` definition (QL2's) and also copy `club_gioi_thieu`; never copy marks or the switch.
- Check LT1 / LT2 (retention, student deletion) and LT3: marks are deleted with the student.
- `tests/test_xt1_xem_truoc.py`, added to the `rls` job in `.github/workflows/web.yml`: each role allowed / refused (other school, other club's
  teacher, parent, anonymous), SETUP and switch off return nothing, unapproved club hidden, one student cannot read another's marks,
  staff and admin cannot read marks, read-only mode, copy, idempotent migration, direct `club` / `term` reads in PRECHECK still refused.
  Also run every `tests/` file that greps for `sao_chep_hoc_ky` or `gan_chan_chi_doc`.

## 3. Lot 2 (must ship): screens → MILESTONE 2
- Student: page `s/[org]/cau-lac-bo`, grouped by session day, Hairline rows, one mark button per row, filter "đã đánh dấu". Link to it from
  `s/[org]` when preview is on (today that page only says registration has not opened) and from the registration form.
- `ChiTietClb` dialog: show the three texts when present, hide empty rows. In the registration form marked clubs carry a small text label;
  keep the club order as it is.
- Before OPEN say that details may still change.
- Teacher (`t/[org]`): a short form for the three texts, folded once filled, with a line that students will read it. Do not type students' names.
- Admin term page: the preview switch, with how many clubs still have no introduction (a count, not a block).
- The PR may reach production before the migration runs: if the function or tables are missing, every existing page must work as today.
- `web/tests/xt1_*.test.ts` for pure helpers and vi/en key parity. Look at real pages in Chromium at 360 and 1280 px, light and dark.

## 4. Out of scope
Photos and video, Q&A (separate item), absence requests, reminders, parent view.

## 5. Done
CLAUDE.md "Done = all five". CHANGELOG, TIEN_DO, registry status updated. Merge when every CI check on the current head is green and there
is no conflict (Truong, 2026-12-23: PRs that are green get merged). Never run the migration on the main Neon branch: list it under "Needs Truong".
