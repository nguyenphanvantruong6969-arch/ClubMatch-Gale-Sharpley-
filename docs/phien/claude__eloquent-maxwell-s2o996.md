# Branch handoff: claude/eloquent-maxwell-s2o996

## Feature / goal
LB4 (web, temporary code): every task takes at most 4 presses from the portal home (Truong, 2026-12-29).

## Current state
- Done: registration in 3 steps, direct links on the admin home, unfolded forms, press counter in CI, docs.
- Tests: `web/tests/lb4_toi_da_bon_lan_bam.test.ts`, `gg1_*`, `av1l_dau_vao`; `node scripts/kiem-lan-bam.mjs --soi scripts/soi/out`.

## Decisions and gotchas
- Counting rule: `docs/ke_hoach/ux/LB4_LUONG_BAM.md`. Rule 18 in `DESIGN.md` section 8.
- A new page must be added to `CANH` in `web/scripts/kiem-lan-bam.mjs`, or the counter fails.
- `doi-cho` form value `clb` is "session:club" or "session:bo"; the action splits it.

## Next steps
1. CI green, then merge.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-29 | Opus | LB4 built, tested, PR opened | |
