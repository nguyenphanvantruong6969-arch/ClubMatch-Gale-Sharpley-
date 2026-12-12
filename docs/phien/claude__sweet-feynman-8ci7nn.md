# Branch handoff: claude/sweet-feynman-8ci7nn

## Feature / goal
TL1 (outside the 33-item registry; Truong asked 2026-12-09): turn CLAUDE.md prose into executable checks, then a
pre-registered blinded ablation (18 cloud sessions) to decide which remaining agent text earns its context. Done.

## Current state
- Done: trigger on `run_history`; `tests/test_bat_bien_may.py` (BB2 AST + behaviour, BB3, BB4, BB7);
  CI job `bat-bien` (kiem_nhanh 20 seeds + `.github/kiem_changelog.py`); ablation run, scored, pruned.
- Results + rule: `docs/ke_hoach/TL1_ABLATION_DANG_KY.md`; raw data `docs/ke_hoach/tl1_probe/`.
- Tests: `tests/test_bat_bien_may.py`, `tests/test_kiem_changelog.py`, `tests/test_skill_soat_ma.py`,
  `tests/test_a13_12_tai_lieu.py`; 71 files touching run_history green (1587) before pruning.
- Open: CI of the final commit not yet seen.

## Decisions and gotchas
- Kept condition B over C: 2 of 3 C runs on T2 read the A text via `git show <parent>:CLAUDE.md` (leak);
  the one clean C run violated invariant 2. Next ablation: put conditions on orphan commits.
- New `run_rbda` parameter ⇒ add it to `THAM_SO_MAU` in `tests/test_bat_bien_may.py` (test fails otherwise).
- `kiem_nhanh.py` stays at `.claude/skills/soat-ma/scripts/` (CI path) though its SKILL.md was removed.

## Next steps
1. Check CI `bat-bien` + full suite on this branch.
2. Truong: decide whether to restore the soat-ma manual 4-tier checklist (git history) as a human-only doc.

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-09 | Opus | TL1 end to end | ablation workers Sonnet, judge Opus subagent |
