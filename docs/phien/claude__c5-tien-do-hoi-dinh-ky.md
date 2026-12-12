# Branch handoff: claude/c5-tien-do-hoi-dinh-ky

## Feature / goal
C5 (web) of Option C: Neon has no Realtime that respects RLS, so the admin progress page (registration counts per
class while a term is open) polls instead. Branched from `claude/c4-vercel-blob` (draft PR #59).

## Plan
- [x] `lib/hoc_ky/hoi_dinh_ky.ts`: refresh every 15 s only while the tab is visible and online; refresh once on return.
- [x] `TienDoLive.tsx` uses it with `router.refresh()`; Supabase browser client (`browser.ts`, `env.ts`) removed.
- [x] Tests: polling helper (fake timers), student pages still never auto-refresh.

## Current state
- vitest 437 passed; lint, typecheck, sentinel build and bundle check clean. No new keys needed.

## Decisions and gotchas
- 15 s is enough for counts that change a few times a minute at most; each poll is a normal server render through RLS.
- Hidden tab means zero requests, so an open-but-forgotten tab does not keep the Neon compute awake.
- `@supabase/ssr` and `@supabase/supabase-js` are now unused by app code; the package removal is part of C8.

## Next steps
1. Truong reviews. 2. C6 PostHog. 3. C7 engine on Neon. 4. C8 remove Supabase.

## Files touched
- web/src/lib/hoc_ky/hoi_dinh_ky.ts (new), web/src/components/hoc_ky/TienDoLive.tsx
- web/src/lib/supabase/browser.ts, web/src/lib/supabase/env.ts (deleted)
- web/tests/hoi_dinh_ky.test.ts (new), web/tests/dang_ky.test.ts, CHANGELOG.md, docs/ke_hoach/TIEN_DO.md

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-12 | Opus | C5 built and tested locally | rule 12 not applied (Truong: just code) |
