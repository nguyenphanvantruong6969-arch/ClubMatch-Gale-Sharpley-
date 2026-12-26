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
- #182, #184, #185, #189 (GL4) and #190 (GL8) are merged.
- 2026-12-26: Truong approved; GL3, GL5, GL6, GL4 migrations APPLIED to production Neon and verified. Record: `docs/ke_hoach/web/GL_MIGRATION_2026-12-26.md`; rollback: `GL_HOAN_TAC_GL3_GL6.sql`; snapshot `snap-lucky-surf-bilti08g`.
- NC1 migration (PR #188) applied to production 2026-12-26 (Truong: "Chạy NC1"); verified; record in GL_MIGRATION_2026-12-26.md, rollback GL_HOAN_TAC_NC1.sql. No new snapshot (limit 1).
- This branch holds only records. No PR.

## Decisions and gotchas
- Branch is from main, not stacked on GL4. The test machine lives in the GL4 branch: `git checkout claude/gl4-luong-chinh -- web/scripts/gl4 && git reset -q HEAD web/scripts/gl4` (excluded locally, never commit here), then `bash web/scripts/gl4/chay.sh <dir>` (recreates the database, so the term data must be rebuilt).
- The cloud VM restarts stop Postgres, dockerd and both servers.
- Never weaken `web/tests/px24_luat_thiet_ke.test.ts`. New dark colours are not planned (DESIGN.md "Open").

## Next steps
1. Nothing pending from this session. Open for Truong: closes_at behaviour, cookie bar wording, Open Graph image, CRON_SECRET on Vercel, GL2 backup secrets.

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
- 2026-12-26: GL3-GL6 migrations applied to production and verified.
