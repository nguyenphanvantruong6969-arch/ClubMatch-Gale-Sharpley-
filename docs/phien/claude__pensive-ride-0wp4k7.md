# Branch handoff: claude/pensive-ride-0wp4k7

## Feature / goal
Web button rules from Truong (2026-12-30). NT1 (merged, PR #308): labels of at most 5 words, one line, short when context is clear;
more visible buttons. NT2 (PR #310, open): at most one button per screen, every button the same size.

## Plan
- [x] NT1: shorten labels, nowrap, tinted secondary level. Merged at Truong's request.
- [x] NT2: only `.btn-primary` is a button inside `main`; secondary and folds are text links; one size (`--nut-rong` x `--nut-cao`).
- [ ] PR #310: CI green, then merge only after Truong says so.

## Current state
- Done: NT2 pushed; local: vitest 2464 passed, lint, typecheck, build, kiem-phong-chu 0, kiem-dung-yen 0, kiem-phan-ung,
  so-khung-cho, kiem-lan-bam pass. kiem-trang-cong has one failure (email hint line at 360px) that main shows too on this machine.
- In progress: nothing.
- Open: waiting for CI on PR #310 and for Truong's answer "merge PR 310 once green?". Session is subscribed to the PR.

## Decisions and gotchas
- No pill shape: guard `px24` forbids it.
- One line except when enlarged text makes the page narrower than 19rem (`@container trang`), otherwise labels overflow (CHU1).
- Exceptions to one size: pressed toggles, cookie bar, header, phone sticky action bar. Google/Microsoft keep their look, same size.
- Use `background-color`, not `background`, on link-styled buttons: the shorthand removes the press overlay (PX28).
- Local Playwright scripts need `executablePath: "/opt/pw-browsers/chromium"` (patch a temp copy, delete after).
- Regenerate skeletons with `node scripts/rut-khung-cho.mjs` after build and soi when button layout changes.

## Next steps
1. On PR events: check CI of the current head, fix red.
2. When Truong approves: merge #310 (merge commit), report.

## Files touched
- web/src/app/{globals,tokens,giu_cho}.css: button styles and size
- web/messages/{vi,en}.json: labels
- web/src/lib/giao_dien/hinh_trang.ts: generated skeletons
- web/tests/nt1_nut_gon.test.ts (+ gg1_a, gg1_d, gg2_nut_mau, bt9): checks
- DESIGN.md, CHANGELOG.md

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-30 | Sonnet | NT1 merged (#308); NT2 opened (#310) | waiting on CI and merge approval |
