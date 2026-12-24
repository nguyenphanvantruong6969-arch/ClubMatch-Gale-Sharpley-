# DR1 protocol (web): reserve groups really hold seats

Follow `_GIAO_THUC_GON.md`, size L (schema + engine input). One Sonnet coder on `claude/gallant-maxwell-qebmbq`, one PR.
The planning Opus session supervises and IS the checker at both milestones: do not start another checker.
Truong, 2026-12-24: «nối dự trữ trên web vào bộ xếp chỗ, mở phiên sonnet làm và bạn giám sát nó».

## 0. Goal and facts found in the code
The admin term page lets a school create reserve groups and paste student codes ("Chỗ giữ cho ban điều hành hoặc thành viên cũ"),
but nothing reaches the engine, so no seat is held. DR1 links a group to one club and sends its members as FA-DAA reserved places.
- Tables `reserve_group`, `reserve_member`: `20261210130000_w3_hoc_ky.sql`. No club link. Writable up to DEMAND_REVIEW (rank 4).
  UPDATE is granted on `name` only, and there is a `reserve_group_immutable` trigger.
- The web runs the engine with `fa_daa` + `wharton`. There `clubs.reserve_capacity` / `reserve_group` are IGNORED (`fa_daa.py`, D6).
  The input that works is the pair list `giu_cho` [(club, student)], read from the So nhap sheet "Giữ chỗ" (`so_nhap.ghi_so_nhap(giu_cho=)`).
  Seats held = members who ranked that club; unused seats go to everyone. More of them than the capacity is NOT capped: `kiem_truoc_fa`
  blocks the run (`fa_giu_cho_vuot_suc_chua`), so DEMAND_REVIEW > ALLOCATED refuses that state (review of milestone 1). Do NOT touch `fa_daa.py` or the core.
- Path: `docNguonXuat` -> `ghepDauVaoXuat` -> `dungBanMau` -> `web/api/phan_bo/chay.py` -> `dk2_so_nhap.py` -> import -> run.
- `app.dau_van_tay_xep` (only in `20261213140000_c1_phan_bo.sql`) does not cover groups: a change after a trial run would go unnoticed.
- `an_danh_dau_vao` rebuilds the input from a fixed key list: a new key is dropped and the public self-check would give another result.

## 1. Rules
- No linked group => identical bytes: JSON has no `giuCho` key, same `bamDauVao`, same SQL fingerprint, same So nhap, same result.
  Prove each with a test. Stored runs must stay valid.
- Priority inputs stay: admin-made group membership only. Never rank, never an earlier run's outcome (CLAUDE.md rule 2).
- A reserved place does not bypass the pass mark, and does not place a student who did not rank the club. FREE clubs cannot be linked.
- Never weaken a guard test. SQL functions: `security definer set search_path = ''`, revoke then grant. No new dependency.
- Copy: «bạn» / «học sinh», never «em»; plain sentences with no comma in the middle; never U+00B7. DESIGN.md section 8 before any UI edit.

## 2. Lot 1 (must ship): SQL + engine input -> MILESTONE 1
- Migration after `20261225120000`, additive and idempotent: nullable `reserve_group.club_id`, same-term FK, deleting the club only clears
  the link; reject a FREE club or a club of another term; column grant for UPDATE; keep RLS, phase limit and audit.
- New `app.dau_van_tay_xep`: append sorted (club, member) pairs of linked groups ONLY when at least one exists. Same digest otherwise.
  Check its callers (round 2, change-club, emergency unlock) still work.
- `docNguonXuat` reads links and members; `ghepDauVaoXuat` / `dungBanMau` emit sorted, de-duplicated `giuCho: [{clb, hs}]` with So nhap codes,
  active students and non-FREE clubs only.
- `dk2_so_nhap.py`: optional `giuCho` -> sheet "Giữ chỗ"; an unknown code is a `LoiBanMau`, never silently dropped. `tu_ban_mau`'s return
  shape has other callers: grep first, keep it compatible.
- `an_danh_dau_vao`: carry `giuCho` with the anonymous codes, no real code may leak. `scripts/tu_kiem_ket_qua.py` must still reproduce the run.
- Round 2 / change-club (`dungNguonVong2`): drop reserved places, the old behaviour. `goi_y_chi_tieu`: must run with `giuCho` present.
- Test first. Must include, through the real `chay.xep`: a reserved student with a losing lottery number gets the seat; the same data
  without the link does not give it; an unused place goes to someone else; below the pass mark is still refused; more members than seats;
  the FULL chain TS JSON -> Python (a TS-produced fixture, not a hand-written one). SQL tests go in the `rls` job of `web.yml`:
  roles, other school, other term, FREE club, phase limit, fingerprint equal without a link and different after link / member change.

## 3. Lot 2 (must ship): admin screen -> MILESTONE 2
- Term page, reserve section: choose the club when creating a group, and set or change it for an existing group while editable. Show club
  name, member count, and a plain warning when the group has no club yet (it holds no seat) or has more members than seats.
- Text states: the group is considered first at that club; only members who ranked it count; the pass mark still applies; unused places
  go to other students. vi + en. The trial-run page needs no new control.
- Real page in Chromium at 360 and 1280 px, light and dark. Finish the DESIGN.md section 8 checklist.
- Optional: remove a member from a group (RLS already allows delete). Drop it if it grows.

## 4. Release order (do not merge)
Merged code deploys at once. If it reads `club_id` before the migration is on the main Neon branch, the admin term page and trial runs
break. Test the migration on a Neon test branch or local Postgres. NEVER run it on the main branch. Do not merge and do not enable
auto-merge: write under "Needs Truong": approve the migration on main Neon, then merge. The supervisor handles that step.

## 5. Reporting
At each milestone: push, update "Current state" in the branch file, then send ONE line to the supervisor session given in your prompt
(`send_message`): `MILESTONE <k> READY <sha>`. Keep working on the next lot; do not wait. Fix what the supervisor returns (max 2 rounds).
Finish: CHANGELOG, TIEN_DO line, checks of CLAUDE.md, PR (Before/After, Defaults I chose, Needs Truong), subscribe, CI green, `DONE <pr url>`.
