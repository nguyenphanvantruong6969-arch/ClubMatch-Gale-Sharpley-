# BN1 protocol (web): cancel a session or change its room

Follow `_GIAO_THUC_GON.md` size M: one Sonnet coder on `claude/bn1-bao-nghi-buoi`, one PR. Checker (Sonnet subagent, read-only) for the SQL only; the
planner session audits the screens (section 6). No kiosk change. Truong, 2026-12-24: «Làm báo nghỉ buổi» (proposed as: the teacher picks a
session, presses one button, the whole club is told, and the student page skips that session).

## 0. Facts found in the code
- A teacher who cancels today must write a club message by hand (NF2). Nothing else learns about it: the student home (TH1) still says «Ngày mai», the .ics
  file still has the event, and the attendance page still offers a list where everybody is present by default.
- `ghi_buoi` deletes the `club_session_log` row when all three fields are empty, so a cancellation cannot live in that table.
- `dang_thong_bao_clb(club, title, body)` already stores the message, notifies every current member, feeds push (NF3) and limits a club to 10 per 24 h.
- `lich_cua_toi` is read by both the student home and `/api/lich/[term]`. Extending it reaches both without another call on the busiest page.
- `diem_danh` turns a P0001 exception into an error code. Check that `diem_danh_ho` does the same.

## 1. Rules
- Who: club staff and school admin (`app.duoc_diem_danh`), phases PUBLISHED / APPEAL / MONITORING. Officers (QL4) and students cannot.
- Dates: today up to 120 days ahead. Refuse today when attendance is already recorded. Never cancel the past.
- Change and message happen in ONE transaction: if the message is refused (limit, length), nothing changes and the teacher sees why.
- A cancelled session has no attendance and never counts as an absence.
- The reason is optional, max 200 characters, and students read it. Say so next to the field and ask not to name students.
- Undo exists («Sinh hoạt lại») and also tells the club.
- Never reaches priority, scores, flags, So nhap (CLAUDE.md rule 2) or the LT3 export.

## 2. Lot 1 (must ship): SQL
Migration, timestamp after `20261225120000`:
- `club_buoi_nghi` (club_id, ngay, PK both; term_id cascade; ly_do; created_by, created_at). RLS on, no direct grant, `app.gan_chan_chi_doc`.
- `bao_nghi_buoi(p_club, p_ngay, p_ly_do, p_tieu_de, p_noi_dung)`, `mo_lai_buoi(p_club, p_ngay, p_tieu_de, p_noi_dung)`,
  `bao_doi_phong(p_club, p_ngay, p_dia_diem, p_tieu_de, p_noi_dung)`: check, write, call `dang_thong_bao_clb`, roll back all when it returns ok = false, audit.
  Pressing twice must not send twice: cancelling a cancelled session or saving the same room returns ok without a new message. Lock the club row first.
  `bao_doi_phong` changes `dia_diem` only and keeps `noi_dung` and `so_phut`; refuse a room change on a cancelled session.
- Trigger on `attendance_session` insert: a cancelled (club, date) raises P0001 `buoi_da_nghi`, for teacher and officer paths.
- `lich_cua_toi`: take the LATEST definition, add to each `muc` item `nghi: [{ngay, ly_do}]` from today on. Change nothing else.
- `nhat_ky_buoi`: add `nghi` (all dates of the term) for the teacher screens.
- `tests/test_bn1_nghi_buoi.py`, added to the `rls` job: every role, other club, other school, wrong phase, past, 121 days, attendance exists, twice, undo,
  message limit rolls the change back, notes kept on room change, officer attendance refused on a cancelled day, a student sees only own clubs, read-only
  mode, idempotent migration. Run every `tests/` file that greps for `lich_cua_toi`, `nhat_ky_buoi`, `attendance_session` or `dang_thong_bao_clb`.

## 3. Lot 2 (must ship): screens
- Attendance page of a club (`DiemDanhClbView`, shared by teacher and admin): for a date from today on, one quiet folded block «Báo nghỉ hoặc đổi phòng»
  under the date. It says how many students will be told, shows the message text before sending, and has one button per action.
  Offer the next scheduled date of the club as a shortcut so the teacher does not have to work out the date.
- Cancelled date chosen: say it is cancelled, show the reason and «Sinh hoạt lại»; no attendance table and no plan form.
- Room: when a teacher changes the room in this block the club is told. The plan form (`NhatKyBuoi`) keeps saving without a message.
- Message text comes from `web/messages` (school language Vietnamese), built on the server, with club, weekday, date, reason or room. Students in the
  English interface get the same text, as with every club message.
- Student home (TH1): skip cancelled dates when finding the next session and say so on that row, for example «Nghỉ 25/12» then «Buổi tới 1/1», with the
  reason. If every remaining date is cancelled say there are no more sessions this term.
- Teacher home (GV1) and the session list (`DsNhatKy`): show a cancelled next session as text, not as a new color.
- `.ics`: add EXDATE for cancelled dates (all-day and timed forms). A calendar already saved on a phone does not update by itself: say this in the hint.
- The PR may reach production before the migration runs: a missing field or function leaves every page as today and hides the new block.

## 4. Tests and copy
- `web/tests/bn1_nghi_buoi.test.ts`: next date with one, several and all dates cancelled; cancelled today; EXDATE; missing `nghi`; vi/en key parity. Run the
  existing tests for `ics`, TH1, GV1, QL3 to QL6 and `px24_luat_thiet_ke.test.ts`.
- Copy: «bạn» / «học sinh» / «thầy cô», never «em»; plain sentences with no comma in the middle; never U+00B7 (check with Python). DESIGN.md section 8.

## 5. Out of scope
School-wide days off set by the admin, make-up sessions, absence requests, parent view, QL1 flags.

## 6. UI/UX audit gate
1. Render script like `web/scripts/th1/` (fake data): attendance page today, future date, cancelled date, attendance already recorded, one student and 30,
   long club name; student home with a cancelled next session with and without a reason, all cancelled; teacher home. vi, and en for one case.
2. When the screens work and the PR is open, send one line to the planner session `session_01YVAyu1AmD89Q9Yvudj5vYp`: PR link, head commit, how to render.
3. The planner replies with BLOCK / NOTE findings. At most 2 fix rounds. While waiting, fix CI or end the turn; do not poll.
4. Merge only after «UI PASS» AND CI green with no conflict. If the permission check blocks the merge call, do not try another way: leave it for Truong.

## 7. Done
CLAUDE.md "Done = all five" plus section 6. CHANGELOG, TIEN_DO, registry: update the existing BN1 entry, do not add a second one. Never run the
migration on the main Neon branch: list it under "Needs Truong", after the XT1 and TH1 ones.
