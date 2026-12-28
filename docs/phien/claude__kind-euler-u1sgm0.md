# Branch handoff: claude/kind-euler-u1sgm0

## Feature / goal
VL1: Apple-style materials on the floating control layer and warm surfaces on public pages (Truong, 2026-12-28).

## Current state
- Done: `web/src/app/vat_lieu.css`, tokens, DESIGN.md sections 2, 4 and 6, tests.
- Tests: `cd web && npx vitest run tests/vl1_vat_lieu.test.ts`; full web suite green locally.

## Decisions and gotchas
- `backdrop-filter` sits on `.site-header` itself: `view-transition-name` stops a pseudo-element inside it from seeing the page.
- `tests/chuyen_dong.test.ts` still forbids blur in `motion.css`; it was not changed. Materials live only in `vat_lieu.css`.
- Portals keep the PM1 greys; only the top bar, menu and bottom bars change there.

## Next steps
1. VL3 (benefit cards slide, `DaiThe.tsx`) and VL2 (home page in the layout of dub.co, `web/src/app/khung_ke.css`) is on the same PR #295; wait for CI.
2. Merge only after Truong says yes in the session.
