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
- PR #214 (base main) is open and subscribed: cookies + lot C. main (with #210) is merged in. Vercel red = daily build limit, not required.
- Local checks after the merge: vitest 1893, lint, typecheck, next build, kiem_nhanh 7/7, 37 related Python tests.
- CI not finished when this was written.
- Truong approved the two migrations and the new copy; the parent ran both on main Neon at about 14:42Z on 2026-12-26
  (functions seen read-only). Do NOT run them again (a rerun moves the cut-off time). Do not merge: the parent merges.
- Passkey: Truong chose to build it (item PK1, another session, branch claude/pk1-passkey). Do not change app.uid() or
  web/src/lib/db/rest.ts.
- main (5e782ba1) merged in; web.yml now finds Postgres tests by the pg fixture, the hand-written list is gone.
- Not verified against the real auth service: sessions page, notice email.
- Test branch br-bold-block-bia5dyiw keeps a test function and one made-up user; it expires by itself on 2026-12-27.

## Decisions and gotchas
- The parent session (session_01YVAyu1mUWtyXB18NTvNPXo) coordinates and merges. Never merge. Never push the av1*
  branches that went into #210.
- Vercel daily build limit hit on 2026-12-26: push only when needed, in one batch.
- Review notes kept as limits: the 15-minute rule exists only in our app; server-side sign-in does not forward the
  browser user agent, so device names are usually unknown (the row then reads as a plain sign-in session).
- Re-authentication before ending a session = the current session is under 15 minutes old (no new email code flow).
- 30/7 days are defaults chosen in the lifetime constant `HAN_PHIEN`; Truong can change them.
- New UI copy (sessions page, sign-out link, privacy cookie sentence) needs Truong's approval.

## Next steps
1. Get #214 green, then tell the parent (it merges).
2. Item 2 (end sessions when a member is disabled) on a new branch, then lot D.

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
| 2026-12-26 | Sonnet | Merged main, opened PR #214 | waiting for CI and Truong |
| 2026-12-26 | Sonnet | Merged main 5e782ba1; recorded migration approval and passkey choice | one push |
