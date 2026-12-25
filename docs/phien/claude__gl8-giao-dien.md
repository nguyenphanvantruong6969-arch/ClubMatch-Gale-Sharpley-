# Branch handoff: claude/gl8-giao-dien

## Feature / goal
GL8 of `docs/ke_hoach/web/GL_KE_HOACH_GO_LIVE.md`: accessibility, page speed, SEO; DESIGN.md section 8 checklist on real pages at 360 and 1280 px.
Findings go to `docs/ke_hoach/web/GL8_GIAO_DIEN.md` with measured numbers.

## Plan
- [ ] Measure accessibility and layout (`web/scripts/gl8/kiem.cjs`)
- [ ] Measure speed and SEO on public pages (Lighthouse in the scratchpad, not committed)
- [ ] Fix, test first
- [ ] Rest of the DESIGN.md "Before you say a page is done" list
- [ ] Findings doc, CHANGELOG, TIEN_DO, PR ready, report to session_01YVAyu3hYvu2heGo7r9wHMX

## Current state
- Done: script `web/scripts/gl8/kiem.cjs`; a run over 76 pages x light/dark x 360/1280 was started.
- Known already: `/favicon.ico` returns 404 (found by the GL4 sweep).
- GL4 is PR #189 (branch `claude/gl4-luong-chinh`), subscribed, waiting for CI.

## Decisions and gotchas
- Branch is from main, not stacked on GL4. The test machine lives in the GL4 branch: `git checkout claude/gl4-luong-chinh -- web/scripts/gl4 && git reset -q HEAD web/scripts/gl4` (excluded locally, never commit here), then `bash web/scripts/gl4/chay.sh <dir>` (recreates the database, so the term data must be rebuilt).
- The cloud VM restarts stop Postgres, dockerd and both servers.
- Never weaken `web/tests/px24_luat_thiet_ke.test.ts`. New dark colours are not planned (DESIGN.md "Open").

## Next steps
1. Read the measurement output. 2. Fix. 3. Speed/SEO.

## Files touched
- web/scripts/gl8/kiem.cjs: measurement script.

## Session log
- 2026-12-25: session C started GL8 after opening PR #189.
