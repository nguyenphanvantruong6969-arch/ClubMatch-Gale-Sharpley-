# Branch handoff: claude/wizardly-lovelace-6sxr3b

## Feature / goal
Planner and UI/UX auditor session (docs only, no product code). It writes a protocol per item, starts one Sonnet coder session for it, and audits
the screens. Truong, 2026-12-23: «mở phiên sonnet làm nhé, bạn chịu trách nhiệm audit UI và UX»; 2026-12-24: «Làm trang học sinh».

## Plan
- [x] XT1 club preview: PR 162 merged (5c9d6f13)
- [x] GV1 teacher home by phase: PR 161 merged (c51d2f28)
- [x] TH1 student home after publication: protocol, coder session, UI audit round 1
- [x] TH1: UI audit round 2 on head 83005a04 (passed)
- [x] TH1 merged: PR 163 (c55b768a)
- [x] BN1 protocol and coder session
- [x] BN1 UI audit (passed, head d9536250)
- [ ] BN1 merged

## Current state (2026-12-24, about 07:45 UTC)
- XT1 (PR 162), GV1 (PR 161) and TH1 (PR 163) are all merged into main.
- BN1 (cancel a session / change room, `BN1_GIAO_THUC.md`): PR 164 on `claude/bn1-bao-nghi-buoi`, coder session_01YVAyu1AGC8wkvxDkawq9PB. UI PASS given for d9536250; it still holds for head 7d003ddc (main with DR1 merged in,
  BN1 screens unchanged). CI rerunning. The coder's merge call was blocked by the permission check; Truong was asked here, no answer yet.
- Migrations not run on any Neon branch: `20261224140000_xt1_xem_truoc_clb.sql`, then `20261225120000_th1_buoi_toi.sql`, then `20261226120000_bn1_nghi_buoi.sql` (in PR 164).
  DR1 (another session, PR 167) added `20261225130000_dr1_nhom_du_tru_clb.sql`, which sorts between TH1's and BN1's.
- Status lines in TIEN_DO and the registry are updated on this branch only; they reach main with the next item's PR.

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
1. If Truong approves: check PR 164 is green, without conflict and has no new screen changes, then merge that head and tell the coder.
2. After BN1: school-wide days off set by the admin is the natural follow-up (left out of BN1).
3. Ideas not approved yet: absence request, cancel session / change room, session reminder, parent calendar, club Q&A.
   Also seen: the attendance table squeezes long club names at 360 px; the result banner does not name its term when a newer term is running.

## Needs Truong
- Run the XT1 and TH1 migrations on a Neon test branch, then on main; then switch the preview on in the term page (before OPEN).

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
| 2026-12-24 | Opus | TH1 UI audit round 2: pass for 83005a04 | Waiting for CI and the merge |
| 2026-12-24 | Opus | TH1 merged; status lines updated | Waiting for the next item |
| 2026-12-24 | Opus | Planned BN1, coder session started | Truong: «Làm báo nghỉ buổi» |
| 2026-12-24 | Opus | BN1 UI audit round 1: 4 blocks, 4 notes | Waiting for the new head |
| 2026-12-24 | Opus | BN1 UI audit round 2: pass for d9536250 | Waiting for CI and the merge |
| 2026-12-24 | Opus | Checked the BN1 head after main was merged in | Waiting for CI and Truong's approval |
