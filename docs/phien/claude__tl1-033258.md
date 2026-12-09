# Branch handoff: claude/tl1-033258

## Feature / goal
TL1-T2 (outside the 33-item registry): option `uu_tien_nv1` in `run_rbda` — at equal exam score in a club,
a student who ranked that club #1 beats one who ranked it lower (before the STB lottery).

## Status: BLOCKED, no production code written (CLAUDE.md working rule 7: invariant conflicts with the item)
- Invariant 2: `compute_club_priority` must never receive or read preference rank; "new criteria may not read them either".
  Machine-enforced by `tests/test_bat_bien_may.py::test_bb2_*` (signature + body must not mention pref/rank/nguyen_vong).
- The only recorded exception (Truong, 2026-11-08, FA-DAA D2) allows rank only for DEFAULT medals at the registration
  layer, with every student able to override; the priority key still reads stored medals. `uu_tien_nv1` is not that.
- Unattended session, so Truong could not be asked; the exception was not granted explicitly for this item.

## Why the invariant matters here (for Truong's decision)
- Rank-based priority makes the club's choice function depend on reported preferences: student-proposing DA stops being
  strategy-proof (ranking a club #1 buys priority there), and the project's anti-endogeneity argument is lost.
- Also a new choice function must pass substitutability / aggregate demand (invariant 8); not checked.

## Compliant alternatives (not built)
1. Reuse FA-DAA medals: a tie-break signal stored separately from rank (CADA-style), overridable by every student.
2. Keep it as measurement-only mode (item A12 style), labelled "không bảo đảm ổn định", outside the default path.
3. Explain to Ban giám hiệu that equal scores already break by the single lottery (fair, strategy-proof).

## Next steps
1. Truong decides: grant an explicit exception (then Opus plans per rule 12 with the invariant text amended and
   `test_bb2` updated deliberately), pick an alternative above, or drop the item.

## Session log (append only)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-09 | Sonnet | Read code + invariant test, stopped, wrote this file | No code, tests or CHANGELOG touched |
