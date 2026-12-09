# Branch handoff: claude/tl1-232faa

## Feature / goal
TL1-T1 (outside the 33-item registry, approved by Truong): optional `gioi_han_nguyen_vong` parameter on `run_rbda` (only the first k preferences of each student are considered). Default None = old behaviour.

## Plan (written by Opus; ticked by Sonnet)
- [x] Failing tests first (`tests/test_tl1_t1_gioi_han_nguyen_vong.py`)
- [x] Truncate a copy of `preferences` at the top of `run_rbda`; validate k (int >= 0, not bool)
- [x] CHANGELOG, TIEN_DO, kiem_nhanh (7/7, 60 cases byte-identical)

## Current state
- Done: all of the above. Related tests (test_pipeline_core, test_bat_bien_may, new file) green; ruff clean. Full suite not run (CI does).
- Not done on purpose: no pass-through in `run_rbda_nhieu_buoi`, `api.run_pipeline`, or UI.

## Decisions and gotchas
- k=0 is allowed (nobody is matched); bool rejected (True is an int in Python).
- `verify_stability` must receive the truncated lists to judge stability under the policy.

## Next steps
1. If the school wants it in the app: separate item to thread it through `run_rbda_nhieu_buoi` / `api`.

## Files touched
- rbda_priority_pipeline.py: new parameter
- tests/test_tl1_t1_gioi_han_nguyen_vong.py: 9 tests
- CHANGELOG.md, docs/ke_hoach/TIEN_DO.md, this file

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-09 | Sonnet | TL1-T1 implemented | unattended session |
