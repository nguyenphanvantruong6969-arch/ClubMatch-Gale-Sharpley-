# Branch handoff: claude/px1-nen-giao-dien

> Read CLAUDE.md, then `docs/phien/PX_GIAO_THUC.md` (§0 answers are final), then this file.

## Feature / goal
Session A of the PX polish plan: PX0 (write the PR scan file) → PX1 primitives + perf → PX2 dark mode → PX7 command palette. Later items in this session are stacked branches created from this one.

## Plan (written by Opus; ticked by Sonnet)
- [x] PX0: docs/ke_hoach/ux/PX_QUET_PR.md (sections per PR #104–#120; sessions B/C/D append)
- [x] PX1: Lighthouse baseline of /vi (mobile) recorded
- [x] PX1: web/src/components/ui/* primitives + vitest
- [x] PX1: loading.tsx skeletons, view transitions, PostHog lazy init, 3 screens migrated; PR + subscribe
- [x] PX2 (branch claude/px2-che-do-toi from PX1): night tokens, cookie toggle, contrast test; PR + subscribe
- [x] PX7 (branch claude/px7-bang-lenh from PX2): Ctrl/⌘K palette; PR + subscribe

## Current state (overwrite each handoff)
- Done so far: PX0, PX1 (primitives, view transition CSS, PostHog idle + GPC/DNT, 3 screens migrated). PX1 PR opened (see session log).
- In progress: nothing; PX1 #126, PX2 #129 (base PX1), PX7 (base PX2) pushed. Waiting for CI events.
- Tests: web vitest 75 files / 772 pass; typecheck, lint, next build clean; kiem_nhanh 7/7.
- Open problems: landing LCP > 2.0 s (3.3 s before, 2.6 s after, simulated) is pre-existing; JS +124 B.

## Decisions and gotchas (keep short)
- Colours fixed (DESIGN.md). No pushes to PR branches #104–#120. Do not merge; leave PRs ready.
- Next 16.5 has no stable app-router View Transitions config: used CSS `@view-transition` (full loads only).
- Turbopack rejects a symlinked node_modules; use `npm ci` in a worktree. `git fetch origin main:refs/remotes/origin/main` before kiem_nhanh.
- PX2: theme set by inline head script from cookie `cm_theme` (not server cookies(), which would make pages dynamic). After PR #112 (CSP nonce) merges, that script needs the nonce. `.band` re-declares light tokens.
- Toast provider lives in a/s/t portal layouts only (root layout would add landing JS).

## Next steps (ordered)
1. First unticked box above.

## Files touched
- docs/phien/PX_GIAO_THUC.md: plan
- docs/ke_hoach/ux/PX_QUET_PR.md, web/src/components/ui/*, web/src/app/ui.css, web/tests/px1_ui.test.ts, PhanTich.tsx, cau_hinh.ts, SignInForm, DangKyForm, notifications page, a/s/t layouts, messages px1

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-20 | Opus (planner) | protocol, registry, branches | |
| 2026-12-20 | Sonnet | PX0 + PX1 coded, checks green | PR opened next |
| 2026-12-20 | Sonnet | PX2 coded, 852 web tests green | PR next |
| 2026-12-20 | Sonnet | PX7 coded; 887 web tests green | PR next; palette not exercised in a real browser (portals need sign-in) |
