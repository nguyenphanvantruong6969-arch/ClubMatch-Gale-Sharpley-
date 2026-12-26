# Branch handoff: claude/pm1-nen-tang-cao-cap

## Feature / goal
PM1 (spec: `PM_GIAO_THUC.md` sections 1-3, 5, 6): warm neutral tokens, flat buttons, calmer header, neutral chips as words, trailing edge, smaller cookie bar.

## Current state
- Done: all seven points of section 3. Real pages checked at 1280 and 360, light and dark, VI and EN. `npm test` 1705 passed, lint, typecheck,
  `kiem-dung-yen` (0 moved), `kiem-phan-ung` pass.
- Next: PR, checker, CI, merge, one line to PM2 (session_01YVAyu3zSvQE7yUcRaaCxpQ).

## Decisions and gotchas
- `--action-edge` is no longer used by any rule but stays in `tokens.css`: `gg2_nut_mau.test.ts` reads it.
- Menu words were already centred in their reserved room (`.chu-co-dinh`, UI13); nothing to change.
- Cookie bar under 48rem: one row (reject, accept, a two-line text link); buttons balance their words.
- `.btn > chu-n` centres the shorter language vertically.
- soi scripts need a headless shell build matching the local `playwright`; here it was symlinked to `/opt/pw-browsers`.

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Sonnet | PM1 coded and checked | |
