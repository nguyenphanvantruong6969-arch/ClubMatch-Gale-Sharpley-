# Branch handoff: claude/wizardly-lovelace-6sxr3b

## Feature / goal
Planner and UI/UX auditor session (docs only, no product code). It planned XT1 (club preview) and GV1 (teacher home by phase), started one
Sonnet coder session for each, and audits their screens. Truong, 2026-12-23: «mở phiên sonnet làm nhé, bạn chịu trách nhiệm audit UI và UX».

## Plan
- [x] Feature ideas checked against the code
- [x] XT1 protocol, coder session, UI audit (2 rounds), merged
- [x] GV1 protocol, coder session, UI audit of head 02474483 (2 rounds, passed)
- [x] GV1: audit the head that merges main and places XT1's form
- [x] GV1 merged

## Current state (2026-12-24, 02:35 UTC)
- XT1: PR 162 merged (5c9d6f13). GV1: PR 161 merged (c51d2f28) at head 3d37c0cb; its coder reports that Truong approved the merge there.
- Migration `web/neon/migrations/20261224140000_xt1_xem_truoc_clb.sql` has not been run on any Neon branch. GV1 has no migration.
- The XT1 plan is on main through PR 162. The GV1 plan is on main through PR 161. This handoff file is only on this branch, which has no PR.

## Sessions
- XT1 coder: session_01YVAytyyR4cqJ9Q45TUoidq (finished)
- GV1 coder: session_01YVAyu3UZaZNbuzvhmfi6Ln
- This planner: session_01YVAyu1AmD89Q9Yvudj5vYp. A successor must tell the GV1 coder its own session id.

## Decisions and gotchas
- The coders wait for «UI PASS» from the planner AND green CI before merging. A pass covers one head and later commits that do not change screens.
- Expected place of `GioiThieuForm`: SETUP / PRECHECK below the setup form; later phases before ARCHIVED folded and quiet; hidden when
  the `club_gioi_thieu` read fails. Keep XT1's `ketQuaLuu` flash check.
- Render GV1: `cd web && npm ci && npx next build && npx vitest run --config scripts/gv1/vitest.config.ts`, then
  `CHROMIUM=/opt/pw-browsers/chromium node scripts/gv1/chup.mjs` (fake data, output in `web/scripts/gv1/out/`; needs NODE_PATH=$(npm root -g)).
- Rendering with `next dev`: open http://localhost, not 127.0.0.1, or Next blocks hydration and buttons look dead.
- To find U+00B7 use Python; `grep $'\u00b7'` misses it in a C locale.

## Next steps (ordered)
1. Remind Truong of the XT1 migration; the preview stays hidden until it runs.
2. TH1 (student home after publication, protocol `TH1_GIAO_THUC.md`): coder session started 2026-12-24 on `claude/th1-trang-hoc-sinh`; audit its screens when it writes.
3. Ideas not approved yet: student home after publication, cancel session / change room, absence request, session reminder, parent calendar,
   club Q&A. Also seen: the attendance table squeezes long club names at 360 px.

## Needs Truong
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
| 2026-12-24 | Opus | GV1 merged; handoff closed | Only the migration and the next item are left |
| 2026-12-24 | Opus | Planned TH1, coder session started | Truong: «Làm trang học sinh» |
