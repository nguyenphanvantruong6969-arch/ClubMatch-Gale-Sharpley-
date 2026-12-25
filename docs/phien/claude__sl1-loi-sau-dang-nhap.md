# Branch handoff: claude/sl1-loi-sau-dang-nhap

## Feature / goal
SL1 (S): Truong, 2026-12-25: «oke fix all of the bugs». The bugs come from a full trial term on a local copy (2026-12-24).

## Current state
- Fixed: notifications page crash, raw key after a phase change, cookie panel over the bottom bar, column names in the activity log, Continue with no club chosen.
- List import overflow at 360 px: the width fix was already on main (GG1). CI now measures it.
- Rename / delete a club: a missing feature, Truong's decision. Not built.
- Checks: `web/tests/sl1_sau_dang_nhap.test.ts`, `tests/test_sl1_ten_cot_nhat_ky.py`, `web/scripts/kiem-trang-cong.mjs` (web.yml, screenshots as artifact `anh-sau-dang-nhap`).

## Decisions and gotchas
- `scripts/cong/may_gia.mjs` plays Neon Auth and the Data API over https with a throwaway certificate, because the app only accepts https addresses.
  The signed-in person is the session cookie `<role>.<phase>`. An RPC without fake data answers with an error code, never `null`.
- Plain React rendering accepts a function on a server page; Next does not. Only the real server shows that class of bug.
- The loading skeleton already holds the real `<h1>`, so a browser check must wait for the skeleton to go, not for the title.
- `main > *` slides in for 220 ms, and a moving element becomes the containing block of `position: fixed`. Pages with `.action-bar` only fade in.
- `--cookie-cao` is set only while the cookie summary is open, not for the settings panel that the reader opens on purpose.

## Needs Truong
- Decide on rename / delete for clubs.

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Opus | Fixes, tests, real-server check in CI | |
| 2026-12-25 | Opus | First CI run: bar jumped during the page-enter slide (fixed); checks now wait for real content | Truong said yes to merging when green |
