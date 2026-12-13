# Branch handoff: claude/c4-vercel-blob

## Feature / goal
C4 (web) of Option C: MEDIA challenge files (student videos/photos) move from Supabase Storage to a private
Vercel Blob store. Branched from `claude/c3-neon-du-lieu` (draft PR #58).

## Plan
- [x] `@vercel/blob` installed; `lib/media/kho.ts` (server-only) issues client upload tokens, heads, reads, records.
- [x] Migration `20261212130000_c4_media_blob.sql`: ledger table `public.media_object`; `media_kiem_tra` reads it.
- [x] Upload: `tai-len` checks `media_upload_ok` with the student's JWT, then issues a token; new `xac-nhan-tep`
      re-checks, heads the real blob and writes the ledger. `LamBai.tsx` uploads with `@vercel/blob/client`.
- [x] Grader read: `/api/media/[...duong]` checks `media_read_ok` with the viewer's JWT and streams the blob.
- [ ] Truong: create a Vercel Blob store set to **Private** and connect it to the project (sets `BLOB_READ_WRITE_TOKEN`).

## Current state
- vitest 433 passed; SQL tests Neon mode 594 passed, Supabase mode 309 passed; lint, typecheck, sentinel build and
  bundle check clean.
- Not run against real Vercel Blob or real Neon (W3/W4 are not applied on any Neon branch yet; C7 does that).

## Decisions and gotchas
- Ledger instead of trusting the browser: `media_kiem_tra` only accepts a file that has a `media_object` row, and
  only the server (as `service_role`) writes rows, after `head()` on the real blob. Size and MIME come from Blob.
- Client token: one pathname, one MIME, 30 MiB, 10 minutes, `allowOverwrite: false`, `addRandomSuffix: false`.
  The token does not pin access, so the store itself must be Private (a public upload then fails).
- Reads go through our server (no public or signed URL leaves it). 404 for both "no permission" and "no file".
  Range requests are forwarded (Blob returns 206 as an ok response; we pass `content-range` through) for Safari.
- The browser Blob client contains the literal name `BLOB_READ_WRITE_TOKEN` (empty in the browser), so the bundle
  check verifies only its value; `auth/boundary.test.ts` keeps our client code from naming it or importing `@vercel/blob`.
- Supabase Storage policies in the W4-L3 migration stay (they only run when a `storage` schema exists); C8 removes them.

## Next steps
1. Truong reviews. 2. C5: Realtime to polling. 3. C6 PostHog. 4. C7 engine on Neon (apply W3/W4/C4 there).

## Files touched
- web/src/lib/media/kho.ts, web/src/lib/media/phuc_vu.ts, web/src/app/api/media/[...duong]/route.ts (new)
- web/src/lib/lam_bai/api.ts, web/src/app/api/lam-bai/[hanhDong]/route.ts, web/src/components/lam_bai/LamBai.tsx
- web/src/lib/thu_thach/cham_diem.ts, web/src/app/[locale]/t/[org]/thu-thach/[club]/cham/page.tsx
- web/supabase/migrations/20261212130000_c4_media_blob.sql (new), web/.env.example, web/scripts/check-bundle-secrets.mjs
- .github/workflows/web.yml, web/package.json, web/package-lock.json
- web/tests/media.test.ts (new), web/tests/lam_bai_api.test.ts, web/tests/thu_thach_diem.test.ts,
  web/tests/auth/boundary.test.ts, tests/test_w4_l3.py, tests/test_c1_neon.py, CHANGELOG.md, docs/ke_hoach/TIEN_DO.md

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-12 | Opus | C4 built and tested locally | rule 12 not applied (Truong: just code) |
