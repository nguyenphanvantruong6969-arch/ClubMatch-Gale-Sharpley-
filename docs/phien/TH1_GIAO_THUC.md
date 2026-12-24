# TH1 protocol (web): student home after publication

Follow `_GIAO_THUC_GON.md` size M: one Sonnet coder on `claude/th1-trang-hoc-sinh`, one PR. Checker (Sonnet subagent, read-only) for the SQL
only; the planner session audits the screens (section 5). No kiosk change. Truong, 2026-12-24: «Làm trang học sinh».

## 0. Problem found in the code
- `web/src/app/[locale]/s/[org]/page.tsx`: in every phase except OPEN the page is titled «Đăng ký câu lạc bộ» and says «Kết quả sẽ hiện ở đây khi
  nhà trường công bố», also after publication, right under the `DaiKetQua` banner saying the result is out.
- The student's club, day and time are only on `/ket-qua`, a long page (reasons, lottery, attendance, waitlist, appeal).
- Data that exists: `docKetQuaCuaToi` (published result), `docChoCuaToi` + `choHienTai` (seat after changes), `lich_cua_toi` (weekday, times, term dates,
  current seats). NOT readable by students: `club_session_log.dia_diem`, the room teachers plan per date (QL3 has no student grant).

## 1. What the page shows
| Phase of the term shown | Page |
|---|---|
| no term, SETUP, PRECHECK, OPEN | exactly as today, XT1 preview link included |
| CLOSED, DEMAND_REVIEW, ALLOCATED | as today («Cổng đăng ký đã đóng…») |
| PUBLISHED, APPEAL, MONITORING | title «Câu lạc bộ của bạn»; one Hairline row per session day: club name, weekday and time, next date, room |
| ARCHIVED | quiet line with a link to the result; no next session |
- The club is the seat held NOW (after round 2, waitlist, swaps), not only the published one. A day without a club says so kindly and leads to the
  open action if there is one (`vong-2`, seat offer), otherwise to the result page. Never soften or hide a missing seat.
- Next date: pure helper from `tu`, `den`, `thu`, times and "now" in Asia/Ho_Chi_Minh. Today counts until the end time. Before `tu` show the first
  date; after `den` say the sessions of this term have ended. No calendar set: show the day label and leave date and time out, no error.
- Room only when planned for that date. Unknown room: leave it out, never «Chưa có thông tin».
- Order of the page: things waiting for the student (seat offer, round 2, week-3 survey) first, then the clubs, then unread club messages (count + link),
  then quiet links: result and reasons, events, participation record, officer work when it applies.
- One filled button at most, and only when something waits for an answer.
- Do not mark club messages as read here; `/ket-qua` does that.
- `DaiKetQua` must not repeat what this page shows. Hide it on the home page only if the home page itself always offers the way to the result,
  also when a newer term is OPEN and the result belongs to an older one.
- The first student tab is named «Đăng ký» in every phase. Rename it «Câu lạc bộ» / "Clubs" for all phases (same place, same link).
- Never show another student's data, a rank against others, or a chance of getting in.

## 2. SQL (small migration, timestamp after `20261225110000`)
- `buoi_toi_cua_toi(p_term)`: for the caller's own current seats (`app.cho_hien_tai`), active membership, phase PUBLISHED / APPEAL / MONITORING:
  club_id, ngay, dia_diem for planned dates from today (Vietnam time) to 14 days ahead, only rows with a room.
- Never return `noi_dung` (teachers may write private notes there), `so_phut` or `updated_by`. No new grant on the table.
- `security definer set search_path = ''`, `{ok, data, errors}`, revoke then grant; read-only.
- Tell teachers: one line under the room field in `NhatKyBuoi.tsx` saying students of the club see the room.
- The PR may reach production before the migration runs: if the function is missing, the page shows everything except rooms.
- `tests/test_th1_buoi_toi.py`, added to the `rls` job: own club only, moved student sees the new club and not the old one, other school, teacher,
  parent, anonymous, wrong phase, past date, 15 days ahead, notes never in the output, idempotent migration.

## 3. Reads
In parallel, once per term. A failed read hides its own part and never blanks the page; if the result itself fails to load, say so and give the next step.
The page is opened by hundreds of students in the first minutes after publication: keep the number of calls close to today's and state it in the PR.

## 4. Tests and copy
- `web/tests/th1_trang_hoc_sinh.test.ts`: phase table, next-date helper (today before / after the end time, before `tu`, after `den`, no time, no calendar),
  changed seat, no club, failed reads, vi/en key parity. Run every `web/tests/` file that names `tabHocSinh`, `DaiKetQua`, `s/[org]/page`; change an expected
  tab label only where this protocol renames it.
- Copy: «bạn» / «học sinh», never «em»; plain sentences with no comma in the middle; never U+00B7 (check with Python, not grep). DESIGN.md section 8.

## 5. UI/UX audit gate
1. Add a render script like `web/scripts/gv1/` (fake data): OPEN; CLOSED; PUBLISHED with 1 and 3 days; one day without a club and an open round 2;
   seat offer; moved seat; no calendar; no room; ARCHIVED; long club name; result failed to load; new term OPEN with an old result. vi, and en for one case.
2. When the screens work and the PR is open, send one line to the planner session `session_01YVAyu1AmD89Q9Yvudj5vYp`: PR link, head commit, how to render.
3. The planner renders at 360 and 1280 px, light and dark, and replies with BLOCK / NOTE findings. At most 2 fix rounds. While waiting, fix CI or end the turn.
4. Merge only after «UI PASS» AND CI green with no conflict. If the merge call is blocked by the permission check, do not try another way: leave it for
   Truong to approve and say so.

## 6. Done
CLAUDE.md "Done = all five" plus section 5. CHANGELOG, TIEN_DO, registry updated. Never run the migration on the main Neon branch: list it under
"Needs Truong".
