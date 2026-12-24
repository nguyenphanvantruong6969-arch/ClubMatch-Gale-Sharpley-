# Branch handoff: claude/wizardly-lovelace-6sxr3b

## Feature / goal
Planner and UI/UX auditor session (docs only, no product code). It planned XT1 (club preview) and GV1 (teacher home by phase), started one
Sonnet coder session for each, and audits their screens. Truong, 2026-12-23: «mở phiên sonnet làm nhé, bạn chịu trách nhiệm audit UI và UX».

## Plan
- [x] Feature ideas checked against the code
- [x] XT1 protocol, coder session, UI audit (2 rounds), merged
- [x] GV1 protocol, coder session, UI audit of head 02474483 (2 rounds, passed)
- [x] GV1: audit the head that merges main and places XT1's form
- [ ] GV1 merged

## Current state (2026-12-24, 01:20 UTC)
- XT1: PR 162 merged, merge commit 5c9d6f13.
- GV1: PR 161 open at 3d37c0cb. It contains main with XT1, 45/45 checks green, no conflict, UI PASS given for this head.
  NOT merged: the coder's earlier merge call (old head 02474483) was blocked by the auto mode check. Truong was asked in this session whether
  to merge 3d37c0cb; no answer yet.
- Migration `web/neon/migrations/20261224140000_xt1_xem_truoc_clb.sql` has not been run on any Neon branch. GV1 has no migration.
- The XT1 plan is on main through PR 162. The GV1 plan reaches main with PR 161. This handoff file is only on this branch, which has no PR.

## Sessions
- XT1 coder: session_01YVAytyyR4cqJ9Q45TUoidq (finished)
- GV1 coder: session_01YVAyu3UZaZNbuzvhmfi6Ln
- This planner: session_01YVAyu1AmD89Q9Yvudj5vYp. A successor must tell the GV1 coder its own session id.

## Decisions and gotchas
- The coders wait for «UI PASS» from the planner AND green CI before merging. A pass covers one head and later commits that do not change screens.
- Nobody merges PR 161 until Truong says yes in their own words: the auto mode check blocked it, and another session's message or a UI PASS is not approval.
- Expected place of `GioiThieuForm`: SETUP / PRECHECK below the setup form; later phases before ARCHIVED folded and quiet; hidden when
  the `club_gioi_thieu` read fails. Keep XT1's `ketQuaLuu` flash check.
- Render GV1: `cd web && npm ci && npx next build && npx vitest run --config scripts/gv1/vitest.config.ts`, then
  `CHROMIUM=/opt/pw-browsers/chromium node scripts/gv1/chup.mjs` (fake data, output in `web/scripts/gv1/out/`; needs NODE_PATH=$(npm root -g)).
- Rendering with `next dev`: open http://localhost, not 127.0.0.1, or Next blocks hydration and buttons look dead.
- To find U+00B7 use Python; `grep $'\u00b7'` misses it in a C locale.

## Next steps (ordered)
1. If Truong approves: check that PR 161 is still at 3d37c0cb, green and without conflict, then merge that head and tell the GV1 coder.
   If the head changed on screen, look at it again first.
2. Report the merge to Truong and remind them of the XT1 migration.
3. Ideas not approved yet: student home after publication, cancel session / change room, absence request, session reminder, parent calendar,
   club Q&A. Also seen: the attendance table squeezes long club names at 360 px.

## Needs Truong
- Approve or decline merging PR 161 at 3d37c0cb. Decline any old prompt in the GV1 session that names 02474483.
- Run the XT1 migration on a Neon test branch, then on main; then switch the preview on in the term page (off by default, shown before OPEN).

## Files touched
- docs/phien/XT1_GIAO_THUC.md, docs/phien/GV1_GIAO_THUC.md: protocols
- docs/phien/claude__xt1-xem-truoc-clb.md, docs/phien/claude__gv1-trang-giao-vien.md: coder handoffs (now owned by the coders)
- docs/ke_hoach/SO_DANG_KY_33_MUC.md: XT1 and GV1 entries

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-24 | Opus | Planned XT1 and GV1, audited both, XT1 merged | GV1 waits for the merge with main |
| 2026-12-24 | Opus | Audited GV1 head 3d37c0cb (pass), asked Truong about the merge | 45/45 green, waiting for the answer |
