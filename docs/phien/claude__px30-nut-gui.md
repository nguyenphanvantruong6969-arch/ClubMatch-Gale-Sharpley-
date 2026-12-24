# Branch handoff: claude/px30-nut-gui

## Feature / goal
PX30, phase 3 of 5: every submit button shows that it is working and blocks a second send (DESIGN.md L2, L13).

## Current state
- Done: `NutGui` in every form that calls the server, shared off state, confirmation at the button of the registration form.
- Tests: `web/tests/px30_nut_gui.test.ts` (also fails when a new plain submit button appears in a server form).

## Decisions and gotchas
- Spinner beside the label, chosen for Truong; change it only in `.nut-cho` (`ui.css`).
- The spinner sits in the button's padding, so the size never changes. In text buttons it stands after the label.
- `NutGui` holds no translated text (many trees have no provider): it sends an event and `BaoDangXuLy` speaks.

## Next steps
1. PX31 wording, PX32 long waits and drag.

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-24 | Opus | Built phase 3 | |
