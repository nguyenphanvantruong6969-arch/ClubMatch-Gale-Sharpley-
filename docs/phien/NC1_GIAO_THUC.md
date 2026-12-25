# NC1 protocol (web): school-wide days off

Follow `_GIAO_THUC_GON.md` size M: one Sonnet coder on `claude/nc1-ngay-nghi-chung`, one PR. Checker (Sonnet subagent, read-only) for the SQL only; the
planner session audits the screens (section 6). No kiosk change. Truong, 2026-12-25: «Làm ngày nghỉ chung» (proposed as: the admin enters a holiday or
exam week once and every club is off).

## 0. Facts found in the code
- BN1 cancels one session of one club (`club_buoi_nghi`). For Tết every club must do it alone. Everything that follows a cancellation already exists:
  `lich_cua_toi.muc[].nghi` (student home, teacher home, .ics EXDATE), `nhat_ky_buoi.nghi` (attendance page), trigger `app.chan_buoi_nghi`.
  So feed the school's days off into those same places instead of teaching each screen a second source.
- The admin sets the term dates and weekly times on `a/[org]/hoc-ky/[term]/lich` (`lich_hoc_ky`, `dat_lich`). Days off belong on that page.
- `tinh_hinh_clb` (QL1) flags a club after 14 days without attendance: a holiday would flag every club.
- A notice to 800 students cannot be taken back. Entering a holiday in September must not send anything by itself.

## 1. Rules
- Who: `public.term_admin` (keep its present definition, GL3 changed platform-admin access). Any phase before ARCHIVED. Teachers and students only read.
- An entry is a name (1 to 100 characters, students read it) and a date range (1 to 60 days, end not before today, inside the term dates when set).
  At most 30 entries per term. Overlapping entries are allowed and count once.
- A date is off when the club cancelled it OR the school is off. Recorded attendance wins: a day with an attendance session is not shown as off.
- A teacher cannot reopen or change the room of a school day off, and cancelling it does nothing and sends nothing.
- Removing an entry that has started keeps its past days (end date becomes yesterday); one that has not started is deleted. When its notice had been sent,
  the same people are told that sessions take place as usual.
- Sending is a separate action per entry, once, with the number of people shown first. It reaches students holding a seat, and staff, of clubs that
  have a session in the range; phases PUBLISHED / APPEAL / MONITORING only. Changing dates after sending: remove and add again.
- Never reaches priority, scores, flags, So nhap (CLAUDE.md rule 2) or the LT3 export. Term copy does not copy days off.

## 2. Lot 1 (must ship): SQL
Migration, timestamp after the newest one on main when you start:
- `term_ngay_nghi` (id, term_id cascade, ten, tu, den, da_bao_luc, created_by, created_at). RLS on, no direct grant, `app.gan_chan_chi_doc`.
- One helper `app.ngay_nghi_clb(p_club, p_tu, p_den)` returning (ngay, ly_do, chung) from both sources, one row per date (the school entry wins). Use it in
  `lich_cua_toi`, `nhat_ky_buoi`, `app.chan_buoi_nghi`, `bao_nghi_buoi`, `mo_lai_buoi`, `bao_doi_phong`. Take the LATEST definition of each and change nothing else.
  `nghi` items gain `chung: true|false`; `ly_do` carries the entry's name.
- `them_ngay_nghi`, `xoa_ngay_nghi`, `bao_ngay_nghi`; `lich_hoc_ky` gains `ngay_nghi` with the number of sessions and people affected.
- New notification kinds for the two notices, through the existing list, bell, push (NF3) and `/notifications`. Follow how BN1 / QL6 kinds are wired.
- `tinh_hinh_clb`: subtract days off (school and club) from the days since the last session before raising `lau_chua_diem_danh`.
- `lich_cua_toi` is read by every student after publication: no query per date in a loop; state the plan or timing for 20 clubs and 10 entries in the PR.
- `tests/test_nc1_ngay_nghi.py`, added to the `rls` job: each role, other school, phases, limits, overlap, attendance wins, attendance refused for teacher and
  officer, reopen refused, sending once, who receives, removing before / during / after, QL1 flag, copy, read-only mode, idempotent migration.
  Run every `tests/` file that greps for a function you redefine.

## 3. Lot 2 (must ship): screens
- `…/lich`: a section «Ngày nghỉ chung» with one Hairline row per entry (name, range, sessions affected, notice sent or not) and one short form to add.
  Upcoming entries first, past ones folded. The page keeps one filled button. Notice and removal say what will happen and to how many people before the press.
- After adding, the new row itself offers to send the notice, because it is easy to forget.
- Attendance page on a school day off: say the school is off, with the name; no table, no undo button, link to the next session.
- Student home, teacher home, `.ics`: must follow with no or little new code. Check that a long holiday reads well («Nghỉ 3 buổi từ …»).
- Teachers find out where a day off comes from: the text says it was set by the school.
- The PR may reach production before the migration runs: missing fields leave every page as today and hide the new section.

## 4. Tests and copy
- `web/tests/nc1_ngay_nghi.test.ts`: helpers, missing fields, long holiday, vi/en key parity. Run the tests for ics, BN1, TH1, GV1, QL1, D2 and the design laws.
- Copy follows DESIGN.md section 8 as it is now: professional voice without «bạn» or «thầy cô», full connected sentences, underlined links, no eyebrow, few buttons, no
  wasted space. The page now swaps VI and EN in place (items NN1 to NN3): new words must reserve room as `web/tests/nn2_giu_cho.test.ts` asks. Never U+00B7 (check with Python). Finish the section 8 checklist.

## 5. Out of scope
Public-holiday import, days off for one grade, make-up sessions, parent view, times of day.

## 6. UI/UX audit gate
1. Scenes with fake data through `web/scripts/soi/` (reuse its helpers): lich page empty, 1 entry, 8 entries with sent, unsent and past ones, long name, no
   calendar, before publication; attendance page on a school day off; student home with a two-week holiday; teacher home. vi, and en for one case.
2. When the screens work and the PR is open, send one line to the planner session `session_01YVAyu1AmD89Q9Yvudj5vYp`: PR link, head commit, how to render.
3. The planner replies with BLOCK / NOTE findings. At most 2 fix rounds. While waiting, fix CI or end the turn; do not poll.
4. Merge only after «UI PASS» AND CI green with no conflict. If the permission check blocks the merge call, do not try another way: leave it for Truong.

## 7. Done
CLAUDE.md "Done = all five" plus section 6. CHANGELOG, TIEN_DO, registry: update the existing NC1 entry, do not add a second one. Never run the
migration on the main Neon branch: list it under "Needs Truong".
