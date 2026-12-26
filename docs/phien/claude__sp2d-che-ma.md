# Branch handoff: claude/sp2d-che-ma

## Feature / goal
SP2 lot D (mask the personal code). Stacked on `claude/sp2c-bieu-mau`.

## Current state
- Done: lot D coded; tests D1 to D4; checked in Chromium at 360 and 1280.
- In progress: read-only checker; waiting for lots A to C to merge, then PR.

## Decisions and gotchas
- The button keeps the focus in the field (`mousedown` prevented), so pressing it is not "leaving the field".
- Typing again in a masked field shows the code.
- Only `vao.ma_sai` and `vao.ma_go_sai` show the code again; other errors keep it masked.
- A key that does not change the code (space, hyphen) keeps it masked.
- The label row is 48px tall (tap target), 24px more than before.
- `npx next start` started through `npx` leaves `next-server` running: stop it with `pkill -f next-server` before rebuilding.

## Next steps (ordered)
1. Checker findings fixed (wrong-code errors only, unchanged keystroke, stronger D4).
2. After lot C merges: merge `origin/main`, open the PR, subscribe, merge when green.

## Session log
| Date | What was done |
|---|---|
| 2026-12-26 | Lot D coded and checked locally |
