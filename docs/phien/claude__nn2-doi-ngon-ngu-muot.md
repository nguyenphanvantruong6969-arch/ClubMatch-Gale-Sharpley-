# Branch handoff: claude/nn2-doi-ngon-ngu-muot

## Feature / goal
NN2 (S): Truong, 2026-12-25: make the switch back and forth between English and Vietnamese smoother. Follows NN1 (#176).

## Current state
- Measured first, on the code that was live (first commit of this branch, web.yml run): words changed at 100 % opacity, blocks jumped 16 to 44 px
  in one frame, and going back to Vietnamese loaded 2 to 4 font files after the press.
- `web/src/lib/ngon_ngu/muot.ts`: dissolve, reveal, glide, font preload. `GiuNgonNgu` holds the new words back for 90 ms with `use(promise)`; the refresh is
  a transition, so React keeps the old page on screen meanwhile.
- `web/scripts/do-muot-ngon-ngu.mjs` measures every frame in real Chromium and fails in CI past the limits in `MUC`.

## Decisions and gotchas
- The layout of a refresh can arrive before the page. The old words may fade only after the whole response is in (`veDu`, resource timing), otherwise
  the reader stares at faded words on a slow page. After 1.5 s without that signal the words change without the dissolve.
- Never put `translate` on an ancestor of a `position: fixed` element: it would drag that element along (`boc`).
- No View Transition here: it freezes the page while it takes pictures, and two texts of different length on top of each other look muddy.

## Needs Truong
- Merge.

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Opus | Measured, built, unit tests, frame measurement in CI | |
