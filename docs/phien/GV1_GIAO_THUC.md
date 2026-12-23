# GV1 protocol (web): teacher home follows the phase

Follow `_GIAO_THUC_GON.md` size M: one Sonnet coder on `claude/gv1-trang-giao-vien`, one PR. No kiosk change, no migration, no new SQL.
Truong, 2026-12-23: «Làm trang giáo viên», «mở phiên sonnet làm», and the planner session audits UI and UX (section 5).

## 0. Problem found in the code
- `web/src/app/[locale]/t/[org]/page.tsx` renders a full `PhieuThietLapForm` per club in every phase. After SETUP / PRECHECK it is a long
  disabled form under a "locked" notice.
- It has no link to `/diem-danh`, and `tabGiaoVien` has only Câu lạc bộ and Thử thách. Teachers get there through a notification link or Ctrl K.
- `/diem-danh` holds the real weekly tools (attendance, records, club messages, events, calendar).

## 1. What the page must answer, by phase of each club's term
| Phase | First thing on the page | Setup answers |
|---|---|---|
| SETUP, PRECHECK | the setup form, as today | editable |
| OPEN, CLOSED, ALLOCATED | one sentence: where the term is and what comes next; challenge link for SELECTIVE clubs | read-only facts in `<details>` |
| DEMAND_REVIEW | demand and `TangCho`, as today | read-only facts in `<details>` |
| PUBLISHED, APPEAL, MONITORING | one row per club: name, session day, students, sessions recorded, "needs a look"; main action «Điểm danh» | `<details>`, below |
| ARCHIVED | only under a folded "Học kỳ trước" group | record link (`ho-so-clb`) |
- Running terms come first. A teacher with several clubs sees compact rows, never a stack of forms, once a term is past PRECHECK.
- Read-only facts are text (`dl`), not disabled inputs.
- One main action per view (Hick). Class list, club messages, events and club record are quiet text links next to the club they belong to.
  A homeroom teacher keeps the class link, but it must not compete with «Điểm danh».
- No club and no homeroom class: say who assigns clubs and what will appear here.

## 2. Navigation
- Add tab «Điểm danh» to `tabGiaoVien` when the teacher has a club in PUBLISHED / APPEAL / MONITORING; the attendance pages show the same tabs. The two
  current callers keep today's output by default (new parameter defaults to old behaviour).
- `/diem-danh` picks the first matching term only. If a teacher's clubs span two running terms, home links go to the club directly.

## 3. Data
Reuse `docClbDiemDanh` (counts), `session_day`, existing readers. Same RLS scope. Read in parallel, once per term, never once per club. If counts fail
to load, still show clubs and links, and say the numbers did not load (never show 0). Put phase → view logic in a pure helper.

## 4. Tests and copy
- `web/tests/gv1_trang_giao_vien.test.ts`: every phase, several terms, SELECTIVE, homeroom only, no club, failed counts, vi/en key parity.
  Update `tab_cong.test.ts` only by adding cases. Run `web/tests/auth/{portal,trang_cua_toi}.test.ts` and `px24_luat_thiet_ke.test.ts`.
- Copy: «bạn» / «học sinh», never «em»; plain sentences with no comma in the middle; never U+00B7. DESIGN.md section 8 and its checklist.
- XT1 (`claude/xt1-xem-truoc-clb`) adds a short introduction form to the same page. If XT1 merges first, merge main and place that form with the setup
  answers. If not, leave it to XT1; do not build it here.

## 5. UI/UX audit gate (replaces the checker for the screens)
1. When the screens work, commit screenshots to NO branch. Push the code, then send one line with `send_message` to the planner session
   `session_01YVAyu1AmD89Q9Yvudj5vYp`: PR link, head commit, how you rendered the pages (script path or command) so the auditor can rerun it.
2. The planner checks out the head, renders it at 360 and 1280 px, light and dark, and replies with findings: BLOCK (must fix) or NOTE (optional).
3. At most 2 fix rounds. Merge only after the planner replies «UI PASS» AND CI is green with no conflict. While waiting, fix CI or end the turn; do not poll.
The render script must use fake data only, and cover: PRECHECK, OPEN, DEMAND_REVIEW, MONITORING with 1 and 4 clubs, long names, no club.

## 6. Done
CLAUDE.md "Done = all five" plus section 5. CHANGELOG, TIEN_DO, registry updated.
