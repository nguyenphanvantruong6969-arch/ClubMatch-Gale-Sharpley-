# Branch handoff: claude/px2-sua-cookie-may-chu

> Read CLAUDE.md, then `docs/phien/PX_GIAO_THUC.md` (§0 answers are final), then this file.

## Feature / goal
PX2-FIX1. After PR #129 (PX2 night mode + PX7 palette) merged, the theme choice was still applied by an inline `<script>` in `<head>`. PR #112 added a CSP nonce, so the script is blocked and the cookie choice does not persist. This branch reads cookie `cm_theme` on the server in the root layout and sets `data-theme` on `<html>`. No inline script. Part of session A of the PX polish plan.

## Plan
- [x] PX0 scan file, PX1 primitives, PX2 night mode, PX7 palette (PRs #126, #129 merged into main)
- [x] PX2-FIX1: server-side cookie read (PR #139, base main)
- [ ] CI green on #139; fix red myself (max 3 rounds per failure)
- [ ] Optional follow-up only if Truong asks: merge #139

## Current state (overwrite each handoff)
- Done so far: PX0, PX1, PX2, PX7 merged by Truong. #139 open with the layout fix: `layout.tsx` (cookies() + `cheDoTuCookie`), `che_do.ts` (removed `TAP_LENH_CHE_DO`), `px2_che_do_toi.test.ts`, CHANGELOG entry.
- In progress: waiting for GitHub Actions on #139 (head after commit "PX2-FIX1").
- Tests: web vitest 1047 pass, typecheck, lint, `next build` clean, `kiem_nhanh.py` 7/7 (local). Build output checked: cookie `cm_theme=dark` renders `data-theme="dark"`.
- Open problems: Vercel previews fail with "api-deployments-free-per-day" rate limit (plan limit, not code). Landing LCP simulated median 3.3 s (real throttled 768 ms) is a note, not a blocker.

## Decisions and gotchas (keep short)
- Do not merge; Truong merges. Do not push to other people's PR branches.
- Old branches `claude/px2-che-do-toi` and `claude/px7-bang-lenh` hold post-merge commits and are unused; do not delete them.
- Another Claude session once pushed a "Merge origin/main into PX2" commit to the px2 branch in parallel; merge, never force-push.
- Turbopack rejects a symlinked node_modules; use `npm ci` in a worktree. Run `git fetch origin main:refs/remotes/origin/main` before `kiem_nhanh.py`.
- jsdom@31.3.0 is a pinned devDependency for keyboard tests (palette).

## Next steps (ordered)
1. On a CI event for #139: read only failing jobs (tail <= 100 lines), group by root cause, fix, one push per batch.
2. If CI is green and no conflict, report once and stop; do not merge.

## Files touched
- web/src/app/[locale]/layout.tsx: read cookie on the server, `data-theme` on html, no inline script
- web/src/lib/giao_dien/che_do.ts: `cheDoTuCookie`, removed the inline-script constant
- web/tests/px2_che_do_toi.test.ts: server-cookie case replaces the script case
- CHANGELOG.md: PX2-FIX1 entry
- docs/phien/claude__px2-sua-cookie-may-chu.md: this handoff

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-20 | Sonnet | PX0, PX1, PX2, PX7 coded, PRs #126/#129/#130 | planner batch applied |
| 2026-12-21 | Sonnet | #126 and #129 merged by Truong; found inline script blocked by CSP nonce; opened #139 | context ~400k handoff |
