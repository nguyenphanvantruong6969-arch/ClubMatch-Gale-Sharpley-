# Branch handoff: claude/nn2-doi-ngon-ngu-muot

## Feature / goal
NN2 (S): Truong, 2026-12-25: make the switch back and forth between English and Vietnamese smoother, and keep every button and object in the same
place in both languages. Follows NN1 (#176).

## Current state
- Measured first, on the code that was live (first commit of this branch, web.yml run): words changed at 100 % opacity, blocks jumped 16 to 44 px
  in one frame, and going back to Vietnamese loaded 2 to 4 font files after the press.
- `web/src/lib/ngon_ngu/muot.ts`: dissolve, reveal, font preload. `GiuNgonNgu` holds the new words back for 90 ms with `use(promise)`; the refresh is
  a transition, so React keeps the old page on screen meanwhile.
- `web/src/i18n/giu_cho.ts` + `web/src/app/giu_cho.css`: each text cell reserves the room of the longer version. `dich.ts` / `dich_may_chu.ts` wrap
  next-intl; the other language's messages arrive under `messages._kia`.
- `web/scripts/do-muot-ngon-ngu.mjs` measures every frame; `web/scripts/kiem-dung-yen.mjs` compares every element's box in VI and EN. Both run in CI.

## Decisions and gotchas
- The other version is an attribute drawn by `::before` with `visibility: hidden`, not a second element: no script, no doubled words for screen
  readers, search or copy. Only `t.doan` (paragraphs with links or bold words inside) renders a second copy, `aria-hidden` and `inert`.
- On custom elements React writes `aria-hidden={true}` as an empty attribute, which means nothing. Use the string "true".
- Never use `t.giu` inside a template string: it returns an element. The soi render fails on "[object Object]".
- Tried and dropped: a wave spreading from the switch, and blocks gliding to a new place. Truong preferred the quiet dissolve and no movement at all.
- The layout of a refresh can arrive before the page. The old words may fade only after the whole response is in (`veDu`, resource timing), otherwise
  the reader stares at faded words on a slow page. After 1.5 s without that signal the words change without the dissolve.
- No View Transition here: it freezes the page while it takes pictures, and two texts of different length on top of each other look muddy.

## Needs Truong
- Nothing: merge on green approved 2026-12-25 («Gộp cả hai PR khi xanh»).

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Opus | Measured, built, unit tests, frame measurement in CI | |
| 2026-12-25 | Opus | Same position and size in both languages, position check in CI | |
