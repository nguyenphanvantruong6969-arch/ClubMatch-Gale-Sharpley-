# Branch handoff: claude/px2-sua-cookie-may-chu

> Read CLAUDE.md, then `docs/phien/PX_GIAO_THUC.md` (§0 answers are final), then this file.

## Feature / goal
PX2-FIX1. After PR #129 (PX2 night mode + PX7 palette) merged, the theme choice was still applied by an inline `<script>` in `<head>`. PR #112 added a CSP nonce, so the script is blocked and the cookie choice does not persist. This branch reads cookie `cm_theme` on the server in the root layout and sets `data-theme` on `<html>`. No inline script. Part of session A of the PX polish plan.

## Plan
- [x] PX0 scan file, PX1 primitives, PX2 night mode, PX7 palette (PRs #126, #129 merged into main)
- [x] PX2-FIX1: server-side cookie read (PR #139, base main)
- [x] Resolve conflicts with main (merge, no rebase)
- [ ] CI green on #139; fix red myself (max 3 rounds per failure)
- [ ] Optional follow-up only if Truong asks: merge #139

## Current state (overwrite each handoff)
- Done so far: PX0, PX1, PX2, PX7 merged by Truong (#126, #129). #139 holds the server-side cookie fix. `main` was merged into the branch at 21/12 (conflicts in CHANGELOG.md and layout.tsx resolved: keep `cheDoTuCookie` read and `DangKyOffline`).
- In progress: waiting for GitHub Actions on #139 (head `273a9f4` after the merge). PR is mergeable; earlier runs were cancelled only because the PR was conflicting.
- Tests: web vitest 1079 pass, typecheck, lint clean, `kiem_nhanh.py` 7/7 (local, after the merge).
- Open problems: Vercel previews fail with `api-deployments-free-per-day` (plan limit; already commented once on #139). Landing LCP is a note only.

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
| 2026-12-21 | Sonnet | Merged main into #139 (layout and CHANGELOG conflicts), tests green, pushed | second ~400k handoff; waiting on CI |
