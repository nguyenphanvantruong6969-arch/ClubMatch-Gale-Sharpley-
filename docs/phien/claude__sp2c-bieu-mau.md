# Branch handoff: claude/sp2c-bieu-mau

## Feature / goal
SP2 lot C (appendix B and C of `SP2_PHU_LUC.md`). Stacked on `claude/sp2b-dang-ky-truong`.

## Current state
- Done: lot C coded; tests `web/tests/sp2_bieu_mau.test.ts`; four notices measured at 0px from the sheet edge in Chromium at 1280.
- In progress: waiting for lots A and B to merge, then PR.

## Decisions and gotchas
- Gap under the title: most of the large gaps are the line kept for the other language (kept on purpose, so nothing moves when the language changes).
- `.page.portal > .form-row` has no margin of its own: 65px became 49px on the manual swap page.
- `.ds-thanh` left as is: links sit 28px low because the bar aligns to field bottoms; the first visible text is already 23 to 32px under the title at 1280px.
- No example where appendix B says so; the existing hint under "reason for no extra group" is unchanged.

## Next steps (ordered)
1. After lot B merges: merge `origin/main`, open the PR, subscribe, merge when green.
2. Lot D on `claude/sp2d-che-ma`.

## Session log
| Date | What was done |
|---|---|
| 2026-12-26 | Lot C coded and checked locally |
