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
- [x] BN1 merged: PR 164 (4228e36c)
- [x] NC1 protocol and coder session
- [x] NC1 UI audit (passed, head 2769f76e)
- [x] NC1 merged: PR 188 (52d97bd8), together with work of other sessions

## Current state (2026-12-26, about 02:00 UTC)
- XT1, GV1, TH1, BN1 and NC1 are merged. No item of this planner session is in progress. main is at 52d97bd8, CI green, Vercel deployed.
- PR 188 was merged at 1a810c96, after other sessions merged their branches (GL4, PM1 to PM3, GL8) into it. The UI PASS was for 2769f76e; `ui.css` and
  the lich page changed after it and were not audited again.
- Read-only check of the main Neon branch on 2026-12-26: NC1 is NOT there (no `term_ngay_nghi`). GL3, GL4, GL5 and GL6 ARE there,
  although TIEN_DO still says not run. NC1 is the only open one found. Until it runs, the days-off section stays hidden.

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
1. Wait for Truong to choose the next item.
2. After the NC1 migration: check that the section shows on the lich page.
3. Ideas not approved yet: absence request, cancel session / change room, session reminder, parent calendar, club Q&A.
   Also seen: the attendance table squeezes long club names at 360 px; the result banner does not name its term when a newer term is running.

## Needs Truong
- Approve running the NC1 migration on Neon (test branch first).
- Switch the club preview on in the term page before OPEN. Try the new pages with real teachers and students.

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
| 2026-12-25 | Opus | BN1 merged; state updated | Waiting for the next item |
| 2026-12-25 | Opus | Planned NC1, coder session started | Truong: «Làm ngày nghỉ chung» |
| 2026-12-25 | Opus | NC1 UI audit round 1: 3 blocks, 4 notes | Waiting for the new head |
| 2026-12-25 | Opus | NC1 UI audit round 2: pass for 2769f76e | Waiting for CI and the merge |
| 2026-12-26 | Opus | NC1 merged; checked Neon read-only: its migration has not run | Waiting for Truong |
