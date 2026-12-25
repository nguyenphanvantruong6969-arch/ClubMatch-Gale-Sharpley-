# Branch handoff: claude/gl3-dot-2

## Feature / goal
GL3 lot 2 of the go-live audit of `web/` (Truong 2026-12-25, session A): the permission and sign-in parts lot 1 (PR #180) left open, plus the secrets / personal-data scan.

## Plan
- [x] Read every `SECURITY DEFINER` function signed-in users can call (177), server actions, API routes
- [x] Sign-in attempt limits (measured on test branch `md4a-thu`)
- [x] Fix: platform admin needs break-glass to allocate / run round 2 / export research data
- [x] Scan the public repo and history for secrets and real personal data
- [x] PR #183 (merged into main, 2026-12-25)

## Current state
- Done: everything above. Findings: `docs/ke_hoach/web/GL3_DOT_2_HAM_VA_DANG_NHAP.md`.
- In progress: nothing. This session has no further assigned work.
- Tests (last run): the whole `rls` job list locally, 2566 passed; PR CI 43/43 green.
- Open: migration `20261226130000_gl3_pa_mo_khoa.sql` is NOT run on production.

## Decisions
- Data-agreement signing stays open to the platform admin without break-glass (LT4 names it platform work).
- No app-side OTP attempt limit: direct calls to Neon Auth would bypass it.
- The coordinator session (session_01YVAyu3hYvu2heGo7r9wHMX) moved GL4 and GL8 to another session. Do not start them here.
- WIP local backend for GL4 (Postgres + PostgREST + fake Neon Auth, only OTP sign-in exercised): branch `claude/gl4-may-thu`. An empty local branch `claude/gl4-luong-chinh` was never pushed.

## Next steps
1. Truong: run the migration on the production Neon branch.
2. Truong: own SMTP in Neon Console; optionally hide the Gmail address in future commits; delete old Neon test branches if new ones are needed (10/10 used).

## Files touched
- `web/neon/migrations/20261226130000_gl3_pa_mo_khoa.sql`: break-glass check in four functions
- `tests/test_gl3_pa_mo_khoa.py`, `.github/workflows/web.yml`: test and CI wiring
- `docs/ke_hoach/web/GL3_DOT_2_HAM_VA_DANG_NHAP.md`, `CHANGELOG.md`, `docs/ke_hoach/TIEN_DO.md`

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Sonnet | GL3 lot 2, secrets scan, PR #183 merged; handoff written | migration pending on production |
