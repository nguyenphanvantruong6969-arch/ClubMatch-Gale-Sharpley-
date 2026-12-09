# Branch handoff: claude/tl1-830275

## Feature / goal
TL1-T2 (outside the 33-item registry): option `uu_tien_nv1` in `run_rbda`. When two students tie on test score at a club,
the one who ranked that club #1 beats the one who ranked it lower, BEFORE the STB lottery number.
Requested by the school board.

## Plan
- [ ] BLOCKED: waiting for Truong's decision (see below). No code was written.

## Current state
- Done: read `compute_club_priority` and `run_rbda`; no code changes.
- Blocker: the request conflicts with CLAUDE.md invariant 2 (and the docstring of `compute_club_priority`):
  the priority key may never read preference rank. The only approved exception (2026-11-08, FA-DAA D2) covers
  DEFAULT medals at the registration layer, not rank-based tie-breaking. Working rule 7 says stop and ask.
- The session was unattended, so nobody could answer; implementing it silently would break an invariant.

## Decisions and gotchas
- Not implemented on purpose. Reasons: (1) invariant 2; (2) with rank-first tie-breaking DA stops being
  strategy-proof for tied students (ranking a club #1 becomes a way to jump the lottery), which is exactly
  what the anti-endogeneity rule protects, and it undermines the "truthful ranking" argument of the project.
- A compatible alternative to propose to the board: keep priority rank-free and use a separate, student-controlled
  signal (like the medals in D2, CADA-style, Abdulkadiroglu-Che-Yasuda 2015) that every student can set freely.

## Next steps
1. Truong decides: (a) add a written exception to invariant 2 for `uu_tien_nv1` (opt-in, default off, so
   default results stay byte-identical), or (b) take the medal/CADA route, or (c) decline.
2. If (a): Opus plans per working rule 12 (protocol file `docs/phien/TL1_T2_GIAO_THUC.md`), then coder + checker.
   Wrap `compute_club_priority` in a new function (like `uu_tien_theo_nhom`), never add a parameter to it;
   label the mode "khong bao dam on dinh / khong chong gian lan" in measurement mode; test 3 datasets x 20 seeds
   that default is byte-identical.

## Files touched
- docs/phien/claude__tl1-830275.md: this note only.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-09 | Sonnet | Stopped at invariant conflict, wrote this note | no code change |
