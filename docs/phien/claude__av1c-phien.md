# Branch handoff: claude/av1c-phien

## Feature / goal
AV1 (web security, OWASP ASVS 5.0 level 3): lot C, sign-in and sessions. This branch also carries the
cookie commits of claude/av1b4-cookie (it is stacked on them). Repo is PUBLIC: general wording only.
Read docs/phien/AV1_GIAO_THUC.md, docs/bao_mat/CHUAN.md, docs/phien/AV1C_KE_HOACH.md. Reply to Truong in Vietnamese.

## Plan
- [x] Cookie rows that waited for DN1 (`__Host-` names)
- [x] Lot C plan + trial of the own passkey step (B is feasible; NOTHING of B is built until Truong decides)
- [x] Item 3: session lifetime 30 days / 7 idle
- [x] Item 1: "Open sessions" page
- [x] Security review of items 1 and 3; findings applied
- [x] Item 5: notice and email when a sign-in method is added (6.3.7, partial); checker findings applied
- [ ] Items 2 and 4: STOPPED as the parent asked. Note: Auth admin endpoints need an admin role that school staff do
  not have; item 2 can use the existing SQL deletion of sessions, item 4 a session-age check. No admin role needed.

## Current state
- Base: claude/ci1-mot-luot-ci (PR #210, a9c51844, not merged at handoff). No PR for this branch yet.
- Pushed (CI does not run on a branch push without a PR).
- Checks at last commit of code: vitest 1854, lint, typecheck, next build, kiem_nhanh 7/7, Chromium 360/1280.
- Migration 20261229100000_av1_han_phien.sql is NOT run on main Neon. 7.3.1, 7.3.2, 7.4.3, 7.5.2 are `mot_phan`.
- Not verified against the real auth service: the sessions page, the user-agent stored for sessions.
- Test branch br-bold-block-bia5dyiw keeps a test function and one made-up user; it expires by itself on 2026-12-27.

## Decisions and gotchas
- The parent session (session_01YVAyu1mUWtyXB18NTvNPXo) coordinates and merges. Never merge. Never push the av1*
  branches that went into #210.
- Parent asked to open the PR only after #210 is on main.
- Review notes kept as limits: the 15-minute rule exists only in our app; server-side sign-in does not forward the
  browser user agent, so device names are usually unknown (the row then reads as a plain sign-in session).
- Re-authentication before ending a session = the current session is under 15 minutes old (no new email code flow).
- 30/7 days are defaults chosen in the lifetime constant `HAN_PHIEN`; Truong can change them.
- New UI copy (sessions page, sign-out link, privacy cookie sentence) needs Truong's approval.

## Next steps
2. When #210 is on main: merge main, open the PR (body: Before/After, Defaults I chose, Needs Truong), subscribe.
3. Items 2 and 4 only when the parent says so.

## Files touched
- web/src/lib/ma_ca_nhan/cookie.ts, vao actions/components, web/messages: cookie names
- web/src/lib/auth/han_phien.ts, web/neon/migrations/20261229100000_av1_han_phien.sql, cron route: lifetime
- web/src/app/[locale]/sessions/, web/src/lib/auth/phien_mo.ts, sign-out page, i18n routes: sessions page
- tests/test_av1_han_phien.py (in web.yml rls list), web/tests/av1b4_*.test.ts, av1c_*.test.ts

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-26 | Sonnet | Cookie rows, lot C plan and trial, items 3 and 1 | handoff at ~400k context |
| 2026-12-26 | Sonnet | Review fixes, item 5, updatedAt and user-agent measured on the test branch | waiting for #210 |
