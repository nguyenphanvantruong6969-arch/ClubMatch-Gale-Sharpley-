# Branch handoff: claude/px32-cho-lau

## Feature / goal
PX32, phase 5 of 5: waits that can pass 10 seconds say what runs and for how long; a dragged ranking row follows the finger (DESIGN.md L3, section 5).

## Current state
- Done: `DongCho` in five places, drag with lift, room making and edge scrolling.
- Tests: `web/tests/px32_cho_lau.test.ts`, `web/tests/phieu_dang_ky.test.ts`.

## Decisions and gotchas
- No percentage and no step name: the allocation service reports no progress.
- Pixel movement is written straight to the rows (`translate`); React state changes only when the target place changes.
- Row places are measured against the list (`offsetTop`), so page scroll and running effects do not disturb them.
- Not tried on a real phone.

## Next steps
1. Merge PX29, PX30, PX31, PX32 in order.

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Opus | Built phase 5 | |
