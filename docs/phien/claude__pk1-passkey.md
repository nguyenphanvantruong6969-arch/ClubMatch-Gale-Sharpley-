# Branch handoff: claude/pk1-passkey

## Feature / goal
PK1: our own passkey step-up for school staff (item registered in `docs/ke_hoach/SO_DANG_KY_33_MUC.md`).
Protocol, design and tests: `docs/phien/PK1_GIAO_THUC.md`. Reply to Truong in Vietnamese. Repo is PUBLIC.

## Plan (written by the planner; ticked by the coder)
- [ ] Lot 1: tables, library, enrol/list/remove keys, recovery codes, step-up record (nothing enforced)
- [ ] Lot 2: enforcement in `app.uid()`, school switch, header forwarding, confirm page
- [ ] Lot 3: enrolment codes, reset by a colleague, notices, audit, guides, ASVS rows

## Current state
- Nothing coded. Base: main at 5e782ba1. PR #214 (sessions, `__Host-` cookies) is not on main yet; merge main once it is.

## Decisions and gotchas
- `app.uid()` is the only place that reads the token identity (checked on main Neon, read only, 2026-12-26).
- The auth token has no session id; the Data API passes request headers to SQL; clients can set any header, so the
  proof must be a value only our server can compute.
- `av1_*` migrations of 20261229 already ran on main Neon; use later timestamps.

## Next steps
1. Read the protocol, then lot 1, test first.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-26 | Opus | Plan and protocol | no code |
