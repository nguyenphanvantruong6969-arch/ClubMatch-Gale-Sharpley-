# Branch handoff: claude/gl4-luong-chinh

## Feature / goal
GL4 of `docs/ke_hoach/web/GL_KE_HOACH_GO_LIVE.md`: walk one term per role on a production build, fix what breaks.

## Current state
- Done: walk, fixes, tests, `docs/ke_hoach/web/GL4_LUONG_CHINH.md`, CHANGELOG, TIEN_DO.
- Tests: web `npx vitest run` 1710 passed (before merging main); RLS subset 223 passed (before merging main).
- Open: PR CI; migration `20261227120000_gl4_ten_nguoi.sql` not run on production (Truong).

## Decisions and gotchas
- The five SQL functions are copied from their running definitions with one line changed. A later migration that redefines them must keep the name lookup.
- Harness: `web/scripts/gl4/chay.sh <dir>`; needs root, Postgres 16, dockerd. The cloud VM restarts stop all services.
- PR #182 (GL5) edits `web/src/lib/hoc_ky/du_lieu.ts` too; the GL4 lines are separate to keep the merge small.

## Next steps
1. Watch PR CI. 2. GL8 on `claude/gl8-giao-dien` (favicon.ico 404 belongs there).

## Session log
- 2026-12-25: session C did GL4.
