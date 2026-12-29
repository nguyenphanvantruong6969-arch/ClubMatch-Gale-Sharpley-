# Branch handoff: claude/trusting-newton-ig9k7z

## Feature / goal
SK1 (temporary code): every portal skeleton is extracted from the real page, so nothing jumps when the content arrives.

## Current state
- Done so far: generator, renderer, measuring script, CI step, docs. One small fix on `a/so-sanh` (overflow at large text, chart names on language switch).
- Tests: `web/tests/sk1_khung_cho_dong_bo.test.ts`, `web/tests/px29_khung_cho.test.ts`, `web/scripts/so-khung-cho.mjs`.
- Open problems: none known.

## Decisions and gotchas
- `hinh_trang.ts` is generated. Never edit it by hand; run `next build`, the `scripts/soi` scenes, then `scripts/rut-khung-cho.mjs`.
- `scripts/soi/out` is git-ignored and never cleaned: delete it after renaming a scene, or old files fail the browser checks.
- `s/ket-qua` and `a/hoc-ky/*/goi-y-chi-tieu` are hand-written recipes (`TAY`) and are exempt from the measurement.
- Thresholds 26 px and 60 % leave room for real words that wrap differently from bars.

## Next steps (ordered)
1. CI green, then merge.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-29 | lead | SK1 built and measured | 126/126 match, mean overlap 0.88 (before: 17/122, 0.66 with stricter limits) |
