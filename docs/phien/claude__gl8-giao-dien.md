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
- GL8 is done and pushed: PR #190, ready for review, unmerged. Findings in `docs/ke_hoach/web/GL8_GIAO_DIEN.md`.
- Local checks passed: 1712 web tests, lint, typecheck, build, kiem-trang-cong, kiem_nhanh 7/7.
- GL4 is PR #189 (head 2b3ec9c, includes merged claude/gl7-giam-sat). Unmerged.
- 2026-12-25 16:22 UTC: CI of both PRs mostly queued (runner backlog). CodeQL failed on #189: alert 21, SSRF, in `web/scripts/tai/may.mjs` (GL6 file, PR #184). Judged a likely false positive, replied on the review thread, told the parent session. Not fixed or dismissed.
- A check-in (send_later) is set for about 17:04 UTC.

## Decisions and gotchas
- Branch is from main, not stacked on GL4. The test machine lives in the GL4 branch: `git checkout claude/gl4-luong-chinh -- web/scripts/gl4 && git reset -q HEAD web/scripts/gl4` (excluded locally, never commit here), then `bash web/scripts/gl4/chay.sh <dir>` (recreates the database, so the term data must be rebuilt).
- The cloud VM restarts stop Postgres, dockerd and both servers.
- Never weaken `web/tests/px24_luat_thiet_ke.test.ts`. New dark colours are not planned (DESIGN.md "Open").

## Next steps
1. Watch CI of #189 and #190; fix red caused by GL4 or GL8.
2. When #189 is green, send its head SHA to session_01YVAyu3hYvu2heGo7r9wHMX. Do not merge.

## Files touched
- web/scripts/gl8/kiem.cjs: measurement script.
- web/src/components/{LocaleSwitch.tsx,vao/GoiYGan.tsx,ket_qua/DaiKetQua.tsx,trang/KhungCho.css}: accessibility and layout-shift fixes.
- web/src/app/globals.css, web/src/app/favicon.ico, the 25 `table-wrap` containers.
- web/tests/gl8_tro_nang.test.ts, docs/ke_hoach/web/GL8_GIAO_DIEN.md, CHANGELOG.md, docs/ke_hoach/TIEN_DO.md.

## Session log
- 2026-12-25: session C started GL8 after opening PR #189.
- 2026-12-25: GL8 measured and fixed; findings written.
- 2026-12-25 16:25 UTC: handoff; waiting on CI; CodeQL alert on #189 reported.
