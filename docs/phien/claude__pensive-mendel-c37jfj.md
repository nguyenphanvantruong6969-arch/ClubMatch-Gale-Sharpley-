# Branch handoff: claude/pensive-mendel-c37jfj

## Feature / goal
Planning session for turning ClubMatch web into a club management tool (QL1 to QL6) and for the design laws (PX24). This branch holds
only the plan commit and this file; the code is on the two PR branches below.

## Plan
- [x] Research and proposal, registry entries QL1 to QL6, `docs/phien/QL_GIAO_THUC.md`
- [x] QL1, QL2 built by a Sonnet session, design rewritten here: PR #156
- [x] PX24 design laws: PR #157 (stacked on #156)
- [x] Screenshots of QL1 to QL6 sent to Truong (mock data)
- [ ] UI fixes for QL3 to QL6, only if Truong says yes (asked 2026-12-23, no answer yet)

## Current state (overwrite each handoff)
- PR #156 (`claude/ql1-ql2-quan-ly-clb`, head 46dba98): 45 checks green, mergeable, waits for Truong.
- PR #157 (`claude/px24-luat-thiet-ke`, head 17746f0 when last read): another session (session_01YVAyu2MjnkzLwnKDFapjTb) pushed QL3 to
  QL6 onto it, holds the PR subscription and handles its CI. This session no longer follows it and has not reviewed that code.
- Nothing half-finished here. No uncommitted code.

## Decisions and gotchas (keep short)
- Truong's style rules: no middle dot in new text; design laws in `DESIGN.md` section 8 (on the PX24 branch); web copy uses «bạn».
- Do not push to `claude/px24-luat-thiet-ke` without telling the other session first: a push cancels its CI and may collide.
- Viewing portal pages without Neon: a local HTTPS mock of Neon Auth and the Data API plus `next dev` with `NEON_DATA_API_URL`,
  `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `NODE_EXTRA_CA_CERTS`. The mock lives only in the session scratchpad.
- Merging is Truong's call for both PRs. Migrations are not run on the main Neon branch.

## UI problems seen in QL3 to QL6 (not fixed)
1. Phone: the attendance table is clipped at the last student (`.table-wrap` max height), scroll inside the table.
2. "Lưu điểm danh" touches the table; date field, role select and their buttons do not line up.
3. One "Xác nhận" button per student makes the teacher page very long.
4. The event proposal form is always open with 7 fields; section 8 asks for `<details>`.
5. Attendance radios use the browser's blue.

## Next steps (ordered)
1. If Truong says yes: message the other session, then fix the list above on the PX24 branch and view it at 360 and 1280 px.
2. If Truong writes "tách PX24": split the design laws (commits 8961e15, 934f464, 6e77734) into their own PR.
3. After Truong merges #156: point #157 at main.

## Files touched
- docs/ke_hoach/SO_DANG_KY_33_MUC.md, docs/phien/QL_GIAO_THUC.md, docs/phien/claude__ql1-ql2-quan-ly-clb.md: plan
- docs/phien/claude__pensive-mendel-c37jfj.md: this file

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-23 | Opus | Plan, QL1/QL2 design rewrite, PX24, screenshots | waits for Truong |
