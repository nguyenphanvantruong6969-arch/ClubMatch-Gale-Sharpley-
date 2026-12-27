# Branch handoff: PK1 closing notes (branch claude/pk1c-van-hanh)

> Path set by the context hook. The feature handoff is `claude__pk1-passkey.md`; read it too.

## Feature / goal
PK1: passkey second step for school staff. Lots 1 to 3 are in main (#215, #233, #257, then #258 and #267).

## Plan
- [x] Lot 3: built and merged by another session (#257)
- [ ] Check through the real Data API that `x-cm-buoc-hai` reaches `app.uid()` and PT403 returns `message: can_buoc_hai`

## Current state (2026-12-27, about 11:45Z)
- Per `claude__pk1-bat-live.md`: the three PK1 migrations are on main Neon, `PASSKEY_BAT=1`, no switch is on.
- The header check is NOT run. The branch named for it (`br-super-scene-bi13xbpg`) is gone (404). `create_branch` returns
  422 `branches limit exceeded` although the list shows 9 branches. No SQL was run on any branch; nothing was deleted.
- This session had built a parallel lot 3 while idle time let another session finish it. It is superseded, was never
  pushed, and sits in a local `git stash` in this container only. Nothing from it needs to be carried over.
- Reported to the planning session `session_01YVAyu1mUWtyXB18NTvNPXo`; waiting for a free branch slot or a named test branch.
- No retry is scheduled.

## Decisions and gotchas
- Do not switch any real school on before the header check passes.
- Do not use backup branches for tests, and delete no branch.

## Next steps
1. When a test branch is available (expires within 24 hours, never production): apply what is missing, run the check
   with made-up accounts and no real email, report requests and status codes without tokens.

## Files touched
- `docs/phien/unknown.md`: this note

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-27 | Sonnet | Parallel lot 3 (superseded, not pushed); Neon header check blocked | planning session informed |
