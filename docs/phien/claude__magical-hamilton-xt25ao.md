# Branch handoff: claude/magical-hamilton-xt25ao

## Feature / goal
PX18 (web): homepage benefit cards reworded from Truong's marked-up screenshot (2026-12-23).

## Current state
- Done: three struck lines removed; chip, forms line, comparison sentence (no number), lottery line, offline title (vi + en).
- Second and third screenshots applied: no comma inside a sentence, "học sinh" instead of "bạn", one-line card titles. Wording of lyDo, p2, p3, p4 is the proposed default; Truong may still swap it.
- PX19: touch feedback on the benefit cards (`LuoiCham.tsx`, `ChamNay.css`); awaiting Truong's review on the preview.
- PX20: logo opening on load and light scroll motion (`MoDau.css`, CSS only).
- PX21: more primitives, tile band, mouse parallax (`DaiHinh.tsx`, `TheoChuot.tsx`, `KhoiHinh.css`).
- PX22: sample-data lines removed, larger root font on wide screens (`globals.css`).
- Tests: `cd web && npm test` (px9_trang_chu.test.ts).

## Decisions and gotchas
- The big card shows no simulated number, so it no longer carries the simulation label. The demo at the bottom still shows numbers and keeps its label.
- Titles in messages/*.json contain non-breaking spaces; exact-match edits can miss them.

## Session log (append only, newest last)
| Date | What was done | Notes |
|---|---|---|
| 2026-12-23 | PX18 wording and layout | wording defaults awaiting Truong's review |
| 2026-12-23 | PX19 touch feedback | CSS scale + linear() spring, no library |
