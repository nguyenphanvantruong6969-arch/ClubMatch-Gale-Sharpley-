# Branch handoff: claude/c8-go-supabase (C8, web)

Base: `claude/c7-dong-co-neon` (PR #62). Draft PR for Truong's review. Do not merge before #62.

## What C8 does
Removes Supabase from the project. After C8 the web app runs only on Neon (Postgres + RLS via the
Data API, Neon Auth), Vercel (Next.js + Python functions), Vercel Blob, Brevo and PostHog.

- npm: removed `@supabase/ssr`, `@supabase/supabase-js`. `@supabase/auth-js` stays in the lockfile only as a
  dependency of `@neon/auth`; our code does not import it (`dang_ky.test.ts` still forbids `@supabase/` imports).
- `web/src/lib/supabase/rest.ts` moved to `web/src/lib/db/rest.ts`. Config is `{ url }` only, read from
  `NEON_DATA_API_URL` (https, ends in `/rest/v1`). No `anonKey`, no `apikey` header.
- Migrations moved: `web/supabase/migrations/` -> `web/neon/migrations/` (file names unchanged).
  Removed two guarded Supabase-only blocks: the `supabase_realtime` publication block (W3-L4) and the
  `storage.buckets` / `storage.objects` policy block (W4-L3). Both were no-ops on Neon, so the Neon catalog
  is unchanged (C7 fingerprint still holds). The superseded W4-L3 body of `media_kiem_tra` still mentions
  `storage.objects`; C4 replaces it with the `media_object` version, so it is never the live definition.
- `web/api/so_nhap/xuat.py`: `dich_xac_thuc(env)` now returns the `rpc/term_admin` URL or None.
  Only `NEON_DATA_API_URL`; http is accepted only for 127.0.0.1/localhost (local fake server in tests).
- CI `web.yml`: removed the "stub Supabase" RLS step, `W2_DB_KIEU`, and Supabase sentinel env vars.
- `check-bundle-secrets.mjs`: removed `SUPABASE_SERVICE_ROLE_KEY`. `.env.example`: removed 4 Supabase vars.
- Messages vi/en `chua_cau_hinh`: now names `NEON_DATA_API_URL`.
- Tests: deleted `web/supabase/tests/stub_supabase.sql`, `chuyen_doi.sang_supabase`, the
  `storage.objects` policy tests in `test_w4_l3.py`, `test_doi_nguoc_sang_supabase` in `test_c1_neon.py`.
  `test_w2_rls.py` keeps `KIEU = "neon"` as a constant (other modules may still import it).
- `KIEN_TRUC_WEB.md` sections 1, 3, 8, 9 and the risk table now describe Neon + Neon Auth + Vercel Blob.

## Checks run (all pass)
- `npm run lint`, `npm run typecheck`, `npm test` (vitest 444).
- `npx next build` with sentinel secrets + `node scripts/check-bundle-secrets.mjs`.
- RLS matrix on local Postgres 16, Neon stub: test_c0_neon, test_c1_neon, test_w2_rls, test_w3_rls,
  test_w3_l4, test_w4_rls, test_w4_l3, test_w4_l4, test_w4_diem_so_nhap.
- test_w3_xuat_auth, test_c7_xuat_neon; doc tests; `kiem_nhanh.py --co-so origin/main`.

## Notes
- Rule 12 (Opus plans, Sonnet codes) not applied: Truong said "just code".
- Truong still has to: remove any `SUPABASE_*` vars from Vercel, and set `NEON_AUTH_BASE_URL`,
  `NEON_AUTH_COOKIE_SECRET`, `NEON_DATA_API_URL` (Next and Python functions), `DATABASE_URL`,
  `BLOB_READ_WRITE_TOKEN`, `NEXT_PUBLIC_POSTHOG_KEY` / `NEXT_PUBLIC_POSTHOG_HOST`.
- When merging, run `web/neon/migrations/*.sql` in order on the main Neon branch.
