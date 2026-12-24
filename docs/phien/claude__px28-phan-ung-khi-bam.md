# Branch handoff: claude/px28-phan-ung-khi-bam

## Feature / goal
PX28, phase 1 of 5 (PX28 to PX32): every pressable control reacts in under 100 ms, before scripts load (DESIGN.md section 8, L1).

## Current state
- Done: `bam.css` overlay, `DangMo.tsx` keeps a pressed link marked, `kiem-phan-ung.mjs` measures every control kind (in `web.yml`).
- Tests: `web/tests/px28_phan_ung_khi_bam.test.ts`.

## Decisions and gotchas
- One gradient overlay (`--bam`, registered with `@property`) on `background-image`. Unlayered `background:` on a control wipes it out: use `background-color`.
- Clicked links get a neutral text color while pressed, because clay on the overlay falls under 4.5:1.
- iPhone before scripts load: tap highlight only. Not checked on a real phone.

## Next steps
1. PX29 skeletons, PX30 submit buttons, PX31 wording, PX32 long waits and drag. One PR each, base main.

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-24 | Opus | Built and measured phase 1 | |
