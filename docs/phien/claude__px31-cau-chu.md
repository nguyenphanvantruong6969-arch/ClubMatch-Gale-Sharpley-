# Branch handoff: claude/px31-cau-chu

## Feature / goal
PX31, phase 4 of 5: confirmations name the result, errors name the way forward (DESIGN.md L19, L20).

## Current state
- Done: own sentence for each term action, submit time and deadline on the registration form, seven lost confirmations now shown.
- Tests: `web/tests/px31_cau_chu.test.ts`.

## Decisions and gotchas
- A new `ok` code needs three things: `OK_HOP_LE`, a sentence in `vi.json`, a sentence in `en.json`.
- Legal texts, consent texts and result reasons were left alone.

## Next steps
1. PX32 long waits and drag.

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Opus | Built phase 4 | |
