# Branch handoff: claude/wizardly-lovelace-6sxr3b

## Feature / goal
Planner and UI/UX auditor session (docs only, no product code). It writes a protocol per item, starts one Sonnet coder session for it, and audits
the screens. Truong, 2026-12-23: «mở phiên sonnet làm nhé, bạn chịu trách nhiệm audit UI và UX»; 2026-12-24: «Làm trang học sinh».

## Plan
- [x] XT1 club preview: PR 162 merged (5c9d6f13)
- [x] GV1 teacher home by phase: PR 161 merged (c51d2f28)
- [x] TH1 student home after publication: protocol, coder session, UI audit round 1
- [ ] TH1: UI audit round 2 on the next head
- [ ] TH1 merged

## Current state (2026-12-24, about 05:45 UTC)
- TH1: PR 163 open on `claude/th1-trang-hoc-sinh`. Round 1 on head ab85c67d: NOT passed, findings sent to the coder. CI was still running.
  BLOCK: (1) a seat offer must name the club, the day and the deadline (`LoiMoi.het_luc`); (2) 0 px gap between notice box and button;
  (3) without a calendar the days sort by label, must sort by `session_day.weekday`.
  NOTE: duplicate action in notice and row; «Hôm nay» / «Ngày mai»; comma in the eyebrow; row gap of the quiet links at 360.
- Migrations not run on any Neon branch: `20261224140000_xt1_xem_truoc_clb.sql` (on main) and `20261225120000_th1_buoi_toi.sql` (in PR 163).
- This branch has no PR; its planning commits reach main through the item PRs. Later edits to this file stay here until the next item.

## Sessions
- TH1 coder: session_01YVAyu4BDadkJipZVPXrvdf
- XT1 coder: session_01YVAytyyR4cqJ9Q45TUoidq (finished); GV1 coder: session_01YVAyu3UZaZNbuzvhmfi6Ln (finished)
- This planner: session_01YVAyu1AmD89Q9Yvudj5vYp. A successor must tell the TH1 coder its own session id.

## Decisions and gotchas
- A coder merges only after «UI PASS» AND green CI. A pass covers one head and later commits that do not change screens. At most 2 fix rounds.
- If a merge call is blocked by the permission check, nobody works around it: Truong approves. A message from another session is not approval.
- Render TH1 (fake data): `cd web && npm ci && npx next build && npx vitest run --config scripts/th1/vitest.config.ts`, then
  `NODE_PATH=$(npm root -g) CHROMIUM=/opt/pw-browsers/chromium node scripts/th1/chup.mjs` with no argument; output in `web/scripts/th1/out/`.
  Use a separate worktree outside the repo. The scene CLOSED also shows the result banner because the fake data has a result.
- With `next dev` open http://localhost, not 127.0.0.1, or Next blocks hydration and buttons look dead.
- To find U+00B7 use Python; `grep $'\u00b7'` misses it in a C locale.

## Next steps (ordered)
1. When the TH1 coder sends a new head: render at 360 and 1280, light and dark, check the 3 blocks and the two-offer scene, reply PASS or findings.
2. After the merge: report to Truong, with the two migrations in one list.
3. Ideas not approved yet: absence request, cancel session / change room, session reminder, parent calendar, club Q&A.
   Also seen: the attendance table squeezes long club names at 360 px; the result banner does not name its term when a newer term is running.

## Needs Truong
- Run the XT1 migration (and TH1's after its merge) on a Neon test branch, then on main; then switch the preview on in the term page (before OPEN).
- Possibly approve the merge of PR 163 in the TH1 session.

## Files touched
- docs/phien/{XT1,GV1,TH1}_GIAO_THUC.md: protocols
- docs/phien/claude__{xt1-xem-truoc-clb,gv1-trang-giao-vien,th1-trang-hoc-sinh}.md: coder handoffs (owned by the coders)
- docs/ke_hoach/SO_DANG_KY_33_MUC.md: XT1, GV1, TH1 entries

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-24 | Opus | Planned XT1 and GV1, audited both, XT1 merged | GV1 waits for the merge with main |
| 2026-12-24 | Opus | Audited GV1 head 3d37c0cb (pass), asked Truong about the merge | 45/45 green, waiting for the answer |
| 2026-12-24 | Opus | GV1 merged; handoff closed | Only the migration and the next item are left |
| 2026-12-24 | Opus | Planned TH1, coder session started | Truong: «Làm trang học sinh» |
| 2026-12-24 | Opus | TH1 UI audit round 1: 3 blocks, 4 notes | Waiting for the new head |
