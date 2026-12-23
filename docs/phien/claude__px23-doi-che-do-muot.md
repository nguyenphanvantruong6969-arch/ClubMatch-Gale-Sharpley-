# Branch handoff: claude/px23-doi-che-do-muot

## Feature / goal
PX23 (web): smooth light/dark and VN/EN switches. Stacked on `claude/magical-hamilton-xt25ao` (PR 153).

## Current state
- Done: whole-page View Transitions for both switches, `data-giu-yen` kept until the next page change, instant scroll restore.
- Tests: `cd web && npx vitest run tests/px2_che_do_toi.test.ts tests/doi_ngon_ngu.test.ts`.

## Decisions and gotchas
- Clearing `data-giu-yen` on a timer restarts every CSS entrance animation (animation-name changes from none).
- Playwright `locator.click()` scrolls the page before clicking the sticky header; use `page.mouse.click` to check scroll restore.

## Session log (append only, newest last)
| Date | What was done | Notes |
|---|---|---|
| 2026-12-23 | PX23 done | merge after PR 153 |
