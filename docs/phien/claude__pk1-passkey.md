# Branch handoff: claude/pk1-passkey

## Feature / goal
PK1: our own passkey step-up for school staff (item registered in `docs/ke_hoach/SO_DANG_KY_33_MUC.md`).
Protocol, design and tests: `docs/phien/PK1_GIAO_THUC.md`. Reply to Truong in Vietnamese. Repo is PUBLIC.

## Plan (written by the planner; ticked by the coder)
- [x] Lot 1: tables, library, enrol/list/remove keys, recovery codes, step-up record (nothing enforced)
- [x] Lot 2: enforcement in `app.uid()`, school switch, header forwarding, confirm page
- [ ] Lot 3: enrolment codes, reset by a colleague, notices, audit, guides, ASVS rows

## Current state
- Lot 1 coded and tested (CSDL suite, web suite, real Chromium with a virtual authenticator). Base: main at 5e782ba1. PR #214 (sessions, `__Host-` cookies) is not on main yet; merge main once it is.

## Decisions and gotchas
- `app.uid()` is the only place that reads the token identity (checked on main Neon, read only, 2026-12-26).
- The auth token has no session id; the Data API passes request headers to SQL; clients can set any header, so the
  proof must be a value only our server can compute.
- `av1_*` migrations of 20261229 already ran on main Neon; use later timestamps.

## Design changes from the check (sent to the planning session)
- Lot 2: the same-school predicate and the read-only trigger treat a null uid as the server; use the first-layer uid there.
- Lot 2: server calls that use the service role for a user must ask the database for `app.uid()` first (guard test on the call sites).
- Lot 2: enforcement and the confirm page follow the database; `PASSKEY_BAT` only hides enrolment and the school switch.
- Lot 1 (done): with a key on the account, every change to keys or codes needs a confirmed session.

## Lot 2 (branch `claude/pk1b-chan`)
- `app.uid()` raises `PT403` `can_buoc_hai` (accepted change from the planning session) instead of returning null.
- Platform-admin switch is `app_setting.pk_bat_pa`. The school switch has SQL but no screen yet: add it in lot 3 with the enrolment codes.
- Emergency off: the two statements at the top of the lot 2 migration.
- Performance on 3000 students: large tables not slower; about 1.5 ms once per new database connection.

## Rules for the release (from the review of PR #215)
- `PASSKEY_BAT` stays off in production until lot 3 is merged (emails on adding or removing a key and on using a recovery code).
- No PK1 migration runs on the main database until Truong approves them all together.

## Next steps
1. Checker on lot 1, then lot 2 on a stacked branch `claude/pk1b-chan`.
2. A temporary Neon branch needs a free slot (10 of 10 used on 2026-12-26).

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-26 | Opus | Plan and protocol | no code |
| 2026-12-26 | Sonnet | Design check, lot 1 | nothing enforced |
