# Branch handoff: claude/magical-hamilton-xt25ao

## Feature / goal
PX18 (web): homepage benefit cards reworded from Truong's marked-up screenshot (2026-12-23).

## Current state
- Done: three struck lines removed; chip, forms line, comparison sentence (no number), lottery line, offline title (vi + en).
- Open (2026-12-23, second screenshot): new wording for the titles of lyDo, p2, p3, p4 and the texts of p3, p4; no comma in the middle of a sentence. Options sent, waiting for picks.
- Earlier: title of card p4 ("Điểm nhập sai, học sinh báo được", `home.loiIch.points.p4.term`). Truong asked for new suggestions; waiting for a pick.
- Tests: `cd web && npm test` (px9_trang_chu.test.ts).

## Decisions and gotchas
- The big card shows no simulated number, so it no longer carries the simulation label. The demo at the bottom still shows numbers and keeps its label.
- Titles in messages/*.json contain non-breaking spaces; exact-match edits can miss them.

## Session log (append only, newest last)
| Date | What was done | Notes |
|---|---|---|
| 2026-12-23 | PX18 wording and layout | p4 title pending |
