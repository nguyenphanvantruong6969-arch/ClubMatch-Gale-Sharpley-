# Branch handoff: claude/gallant-maxwell-qebmbq

## Feature / goal
DR1 (web): link reserve groups to a club and send them to the engine as FA-DAA reserved places. Protocol: `DR1_GIAO_THUC.md`.

## Plan (written by Opus; ticked by Sonnet)
- [x] Lot 1: migration, fingerprint, engine input, self-check package, tests -> MILESTONE 1
- [x] Lot 2: admin screen, copy vi + en, browser check -> MILESTONE 2
- [ ] CHANGELOG, TIEN_DO, PR, CI green. No merge (protocol section 4)

## Current state (overwrite each handoff)
- Lot 1 accepted by the supervisor (round 1). FIX 1 (phase guard), FIX 2 (remove member), FIX 3 (copy) and Lot 2 done.
- Browser check: real page rendered with fake data (`web/scripts/dr1/`), 360 and 1280 px, light and dark, no overflow.
- Next: PR, subscribe, CI. No merge, no migration on main Neon.

## Decisions and gotchas (keep short)
- One club per group (nullable `club_id`): existing groups keep working and hold nothing until linked.
- Use `giu_cho`, not `reserve_capacity`: FA-DAA ignores the latter.
- Round 2 does not use reserved places (old behaviour).

## Next steps (ordered)
1. Lot 1, tests first.

## Files touched
- docs only so far

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-24 | Opus | Plan and protocol | supervises and checks both milestones |
