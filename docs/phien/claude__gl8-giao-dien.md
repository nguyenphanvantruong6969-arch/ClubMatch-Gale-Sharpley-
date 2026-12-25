# Branch handoff: claude/gl8-giao-dien

## Feature / goal
GL8 of `docs/ke_hoach/web/GL_KE_HOACH_GO_LIVE.md`: accessibility, page speed, SEO; DESIGN.md section 8 checklist on real pages at 360 and 1280 px.
Findings go to `docs/ke_hoach/web/GL8_GIAO_DIEN.md` with measured numbers.

## Plan
- [x] Measure accessibility and layout
- [x] Measure speed and SEO on public pages (production, read only)
- [x] Fix, test first
- [ ] Rest of the DESIGN.md "Before you say a page is done" list (not done items are listed in the findings)
- [x] Findings doc, CHANGELOG, TIEN_DO
- [ ] PR ready, green, report to session_01YVAyu3hYvu2heGo7r9wHMX

## Current state
- Fixes committed; 1712 web tests, lint, typecheck, build, kiem-trang-cong pass locally.
- PR #190. PR #189 (GL4, includes merged gl7): send its head SHA to the parent session when CI is green; do not merge.

## Decisions and gotchas
- Branch is from main, not stacked on GL4. The test machine lives in the GL4 branch: `git checkout claude/gl4-luong-chinh -- web/scripts/gl4 && git reset -q HEAD web/scripts/gl4` (excluded locally, never commit here), then `bash web/scripts/gl4/chay.sh <dir>` (recreates the database, so the term data must be rebuilt).
- The cloud VM restarts stop Postgres, dockerd and both servers.
- Never weaken `web/tests/px24_luat_thiet_ke.test.ts`. New dark colours are not planned (DESIGN.md "Open").

## Next steps
1. Watch CI of #189 and #190. 2. Report to the parent session.

## Files touched
- web/scripts/gl8/kiem.cjs: measurement script.

## Session log
- 2026-12-25: session C started GL8 after opening PR #189.
- 2026-12-25: GL8 measured and fixed; findings written.
