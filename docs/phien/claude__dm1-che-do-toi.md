# Branch handoff: claude/dm1-che-do-toi

## Feature / goal
DM1: raise dark mode to the quality of light mode: surface order, text levels, livelier clay, quiet decoration. Brief: `docs/phien/DM1_GIAO_THUC.md`.

## Plan
- [x] Measure the real pages, choose and try the colours (Opus)
- [x] Tests first, then tokens, roles, `DESIGN.md`, checks, PR (Sonnet)

## Current state
- Code and docs done. PR open; Truong looks at the pictures first. **Do not merge without their word.**
- Two roles beyond the brief: `--noi` (menu, toast, cookie banner) and `--khung` (skeleton bars).
- Light: 41 of 46 screenshots identical to the pixel, 5 differ by antialiasing only.

## Next steps
1. Fix red CI if any; wait for Truong.

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-26 | Opus | Brief and colour draft | Draft tried on 10 pages by injected stylesheet |
| 2026-12-26 | Sonnet | DM1 code, tests, docs, screenshots | `gg2` and `pm2` pinned old values, updated |
