# Branch handoff: claude/charming-albattani-p7upd6

## Feature / goal
PX17: fill the empty right side of the home hero with the logo opened up (design 1 of ten, chosen by Truong 2026-12-23), plus flat geometric primitives.

## Current state (overwrite each handoff)
- Done so far: component, layout, messages (vi, en), docs, tests.
- Tests: `cd web && npx vitest run tests/px9_trang_chu.test.ts`.
- Open problems / failing things: none known; wait for CI and Truong's review.

## Decisions and gotchas (keep short)
- Truong found the richer variants (woven logo, tap to rank, tap a name) too complex: keep this picture still and plain.
- "Modern primitive" read as flat geometric shapes: one small circle, one square.
- Text is HTML over the SVG so it keeps its size on phones.

## Next steps (ordered)
1. Truong reviews the PR; merge only on his word.

## Files touched
- web/src/components/trang/LogoLon.tsx, LogoLon.css: the picture
- web/src/app/globals.css, web/src/app/[locale]/page.tsx: hero layout
- web/messages/{vi,en}.json, web/tests/px9_trang_chu.test.ts, DESIGN.md, CHANGELOG.md, registry, TIEN_DO

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-23 | Opus | Ten mock-ups, five variants, then PX17 built from design 1 | Size S, self-check |
