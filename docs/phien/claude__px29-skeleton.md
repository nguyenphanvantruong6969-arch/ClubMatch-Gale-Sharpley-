# Branch handoff: claude/px29-skeleton

## Feature / goal
PX29, phase 2 of 5: a skeleton in the shape of each page (DESIGN.md L18), shown before the consent check finishes.

## Current state
- Done: route table, seven shapes, `KhungCong` frame, `LienKet` for in-app links, `loading.tsx` in every folder with sub pages.
- Tests: `web/tests/px29_khung_cho.test.ts`; pictures: `npx vitest run --config scripts/soi/vitest.config.ts e_khung_cho`.

## Decisions and gotchas
- No `loading.tsx` at the locale root: it would turn a real 404 into a 200. Sign-in, join, consent, vao and register-school have none because they redirect.
- Pages wait for `chanChuaDongY` themselves (cached per request), since Next streams a page beside its layout.
- `LienKet` reloads the page when only the query changes: React would keep the old inputs otherwise.

## Next steps
1. PX30 submit buttons (spinner beside the label), PX31 wording, PX32 long waits and drag.

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-24 | Opus | Built and measured phase 2 | |
