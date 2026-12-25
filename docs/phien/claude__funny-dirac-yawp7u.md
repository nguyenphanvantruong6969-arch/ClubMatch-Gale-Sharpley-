# Branch handoff: claude/funny-dirac-yawp7u

## Feature / goal
Go-live audit of the web app, items GL1 to GL8. Plan and baseline numbers: `docs/ke_hoach/web/GL_KE_HOACH_GO_LIVE.md`.
Truong's choices (2026-12-25): that order, fix as found, one PR per part, first opening for one class or a small group, as fast as quality allows, Claude runs it alone.

## Plan
- [x] GL1 fix `/notifications`, plan
- [ ] GL2 backup, [ ] GL3 permissions, [ ] GL4 main flow, [ ] GL5 allocation parity, [ ] GL6 load, [ ] GL7 monitoring, [ ] GL8 UI

## Decisions and gotchas
- A server page may not render a component that attaches an event handler unless that component file says "use client". `Button` must not get "use client" as is: `lopNut` in the same file must stay callable on the server.

## Next steps
1. Merge GL1 when green. 2. GL2 and GL3, one branch each.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Opus | Baseline audit (read only), GL1 | |
| 2026-12-25 | Opus | GL3 lot 1 on `claude/gl3-phan-quyen-cung-truong`, stacked on GL1 | Left for lot 2: server actions one by one, sign-in limits |
| 2026-12-25 | Opus | GL3 auth review: no RLS hole found; findings doc GL3_PHAN_QUYEN_DANG_NHAP.md committed on gl3 branch, NOT pushed yet (would cancel #180 CI). Push it onto #180 once CI is green, before merge. Neon Console items are Truong-only. |
