# Branch handoff: claude/c3-neon-du-lieu

## Feature / goal
C3 (web) of Option C: data calls on Neon. All user-scoped calls already go through `Rest`, which reads
`NEON_DATA_API_URL` since C2. What was left was the RLS-bypassing service path (answer keys), which used the
Supabase service-role client. Branched from `claude/c2-neon-dang-nhap` (draft PR #57).

## Plan
- [x] `@neondatabase/serverless` installed; `lib/db/admin.ts` runs each query as `service_role` in its own transaction.
- [x] `lib/thu_thach/dich_vu.ts` reads `question_key` with a uuid-array parameter; `lib/supabase/admin.ts` removed.
- [x] CI sentinel build + bundle check cover `DATABASE_URL`, `NEON_AUTH_COOKIE_SECRET`.
- [ ] Truong: `DATABASE_URL` in Vercel (the Neon integration sets it), role must be the one the migrations ran as.

## Current state
- vitest 412 passed, lint, typecheck, sentinel build and bundle check clean.
- Not run against real Neon: W4 (where `question_key` lives) is not applied on any Neon branch yet.

## Decisions and gotchas
- Direct Postgres instead of a service-role JWT: Neon's Data API maps JWTs to `authenticated`/`anonymous`, so a
  BYPASSRLS path has to be a database connection. `set local role service_role` keeps it to the grants the
  migrations made (C1 granted `service_role` to the migration role WITH SET). `DATABASE_URL` must use that role.
- `neon()` HTTP driver: `sql.transaction([sql.query(...), sql.query(text, params)])`, no pooling needed.
- `@supabase/supabase-js` now only remains for `lib/supabase/browser.ts` (Realtime in `TienDoLive`, item C5) and the
  Supabase fallback in `Rest` (removed in C8).

## Next steps
1. Truong reviews. 2. C4: storage to Vercel Blob. 3. C5: Realtime to polling.

## Files touched
- web/src/lib/db/admin.ts (new), web/src/lib/thu_thach/dich_vu.ts, web/src/lib/supabase/admin.ts (deleted)
- web/src/app/api/thu-thach/[club]/ngan-hang/route.ts (comment), web/.env.example, web/scripts/check-bundle-secrets.mjs
- .github/workflows/web.yml, web/tests/db_admin.test.ts (new), web/tests/thu_thach_du_lieu.test.ts,
  web/tests/thu_thach_khoa.test.ts, web/tests/auth/boundary.test.ts, web/package.json, web/package-lock.json
- CHANGELOG.md, docs/ke_hoach/TIEN_DO.md

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-12 | Opus | C3 built and tested locally | rule 12 not applied (Truong: just code) |
