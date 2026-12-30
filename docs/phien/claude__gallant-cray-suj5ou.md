# Branch handoff: claude/gallant-cray-suj5ou

## Feature / goal
Truong (2026-12-30): rescan the web user flows, remove friction, make them faster, add no explanatory text. Temporary item codes LG11 (fewer presses) and LG12 (fewer sequential reads).

## Current state
- Done: 2-step ballot with receipt; OTP auto-submit; bulk approval; term setup keeps form open and returns to the row; attendance date opens on pick; parallel reads.
- Tests: `web/tests/lg11_luong_nhanh.test.ts`, `bt9`, `lb4`, `px30`, `gl6`; whole web suite green locally.
- LG13 (space on phones) and LG14 (foldable admin side bar) coded, tested, viewed at 360 and 1280 px.
- First CI run was red twice: CHU1 (long email at 150 and 200 % text, fixed) and SL1 (two pages stuck waiting at 1280 vi and 1024 en; not reproduced in local full runs, cause not found).
- No migration, no dependency change.

## Decisions and gotchas
- Personal-code QR link does NOT auto-submit: a link holding someone else's code would replace the current session silently.
- Attendance date auto-opens only when picked from the calendar; typing on a keyboard changes the value at every key.
- `docDemand` accepts a promise of club ids so the fallback path still reads `club` once (gl6 guard).
- Side bar state is in memory only: a cookie or browser storage would need new privacy text, which Truong must approve.
- Rejecting a member stays one by one (rare, harder to undo).

## Next steps
1. CI green, then merge.
2. Not done: single-club teacher shortcut, hiding the empty challenge tab, client prefetch tuning.

## Session log
| Date | What was done |
|---|---|
| 2026-12-30 | LG11, LG12 coded, tested, viewed at 360 and 1280 px |
| 2026-12-30 | LG13, LG14 coded; CHU1 failure fixed |
