# Branch handoff: claude/gl8-giao-dien

## Feature / goal
GL8 of `docs/ke_hoach/web/GL_KE_HOACH_GO_LIVE.md`: accessibility, page speed, SEO; DESIGN.md section 8 checklist on real pages at 360 and 1280 px.
Findings go to `docs/ke_hoach/web/GL8_GIAO_DIEN.md` with measured numbers.

## Plan
- [x] Measure accessibility and layout
- [x] Measure speed and SEO on public pages (production, read only)
- [x] Fix, test first
- [ ] Rest of the DESIGN.md "Before you say a page is done" list (open items are listed in the findings)
- [x] Findings doc, CHANGELOG, TIEN_DO
- [x] PR ready, green, reported to the parent session

## Current state
- Finished. #182, #184, #185, #189 (GL4) and #190 (GL8) are merged into main; CI of the #189 and #190 heads was 45/45 green.
- The PR subscriptions were taken over by another session on 2026-12-25; this session no longer follows them.
- Read-only check of production Neon on 2026-12-26: the GL3, GL4, GL5 and GL6 migrations are NOT applied, although the code is on main. Other migrations (for example NC1) were not checked.
- Asked Truong whether to prepare applying them. Waiting for the answer. Nothing was written to production.
- Note before applying: Neon restore history is 6 hours; GL2 (backup secrets) was still open in the plan and was not re-checked.
- This branch was restarted from main after the merge; it holds only this handoff. No PR.

## Decisions and gotchas
- Branch is from main, not stacked on GL4. The test machine lives in the GL4 branch: `git checkout claude/gl4-luong-chinh -- web/scripts/gl4 && git reset -q HEAD web/scripts/gl4` (excluded locally, never commit here), then `bash web/scripts/gl4/chay.sh <dir>` (recreates the database, so the term data must be rebuilt).
- The cloud VM restarts stop Postgres, dockerd and both servers.
- Never weaken `web/tests/px24_luat_thiet_ke.test.ts`. New dark colours are not planned (DESIGN.md "Open").

## Next steps
1. Only if Truong approves: apply the GL3 to GL6 migrations in file-name order, after confirming a backup. A Neon test branch cannot be created (branch limit), so say so first.
2. Open items for Truong: closes_at behaviour, cookie bar wording, Open Graph image, CRON_SECRET on Vercel.

## Files touched
- web/scripts/gl8/kiem.cjs: measurement script.
- web/src/components/{LocaleSwitch.tsx,vao/GoiYGan.tsx,ket_qua/DaiKetQua.tsx,trang/KhungCho.css}: accessibility and layout-shift fixes.
- web/src/app/globals.css, web/src/app/favicon.ico, the 25 `table-wrap` containers.
- web/tests/gl8_tro_nang.test.ts, docs/ke_hoach/web/GL8_GIAO_DIEN.md, CHANGELOG.md, docs/ke_hoach/TIEN_DO.md.

## Session log
- 2026-12-25: session C started GL8 after opening PR #189.
- 2026-12-25: GL8 measured and fixed; findings written.
- 2026-12-25 16:25 UTC: handoff; waiting on CI; CodeQL alert on #189 reported.
- 2026-12-26: all PRs merged; production migrations GL3-GL6 not applied; question sent to Truong.
