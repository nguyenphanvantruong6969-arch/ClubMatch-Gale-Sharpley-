# Branch handoff: claude/upbeat-babbage-p803po

## Feature / goal
PX15 (web): the "Cả trường" demo on the home page moves like falling sand. Truong chose ideas 1 + 2 + 3 of ten:
gravity, spill off a full column, one followed grain with a trail.

## Current state
- Done: `cat_roi.ts` (pure paths and timing), playback in `CaTruongDemo.tsx`, tests, docs. PR open, waiting for CI and Truong.
- Tests: `cd web && npx vitest run tests/px5_mo_phong.test.ts`.

## Decisions and gotchas
- React keeps the positions of the START of a round until the round's `chu` animation finishes; only then `vong` goes up.
  All animations share one end time (`endDelay`), so `play()` never restarts a finished grain.
- Who gets which seat never comes from `cat_roi.ts`; it only reads `viTriTheoVong` and the `runDemo` events.
- `md3_phat_ma.test.ts` has a 10 s time limit; it can fail when run next to `next build`. Alone it passes.

## Next steps (ordered)
1. Truong looks at the motion on a real phone.
2. Idea 7 (two jars side by side) is a possible separate item; not started.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-22 | lead | PX15 built and checked in Chromium at 1280 and 360 px | |
