# Branch handoff: claude/pm3-nam-mau-man-hinh

## Feature / goal
PM3 (web): five screen patterns. Spec: `docs/phien/PM34_GIAO_THUC.md` section 2. PM4 (depth, buttons) follows on `claude/pm4-chieu-sau` from `main` after PR #186 and #187 are merged.

## Current state
- Done: code, `web/tests/pm3_nam_mau.test.ts`, scene `web/scripts/soi/pm3.render.ts`, Chromium pictures (`docs/phien/pm_anh/pm3_*.png`), kiem-dung-yen / kiem-phan-ung / kiem-trang-cong pass, `npm test` passed, lint, typecheck, build.
- PR #191 open. Checker findings fixed except showing the registration link on the student challenge page when registration is closed (kept: the page opens and states the phase).
- Remaining: CI, merge on green.

## Decisions and gotchas
- The first version of the CSS had a missing `}` so all PM3 rules were nested inside `.dong-cho-gio`; a test now holds the brace depth.
- The push row always reserves its status text (hidden until known) so the list below does not move.

## Files touched
- See CHANGELOG entry PM3.

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Sonnet | Reviewed and finished PM3 | see above |
