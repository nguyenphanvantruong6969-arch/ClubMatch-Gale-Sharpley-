# Branch handoff: claude/serene-shannon-x2mf2j

> A fresh session reads CLAUDE.md, then THIS file.

## Feature / goal
TD4 (web only, temporary code). PR 303 (TD1 to TD3) is merged as f658d9a; this branch was restarted from main. Truong, 2026-12-29: the four role taglines must name a real problem; add an effect to the dark and light tiles in both themes.

TD5, same PR: Truong asked to reimagine the top bar in a more luxurious, Apple-like way and allowed rounded shapes.

## Plan
- [x] Taglines VI/EN, glow, device shadow, scroll fan-out
- [x] Unit tests, lint, local browser checks
- [ ] PR open, CI green
- [ ] Merge: only if Truong says so

## Decisions and gotchas
- TD5: the header is a floating glass capsule. Pill shapes are an exception for `.site-header` only (DESIGN.md law 6, px24 test).
- `--header-h` stays the total space the header takes. The phone rule sits outside `@layer`, otherwise the root block wins.
- The school tagline says "tối ưu" at Truong's request. Student-proposing DA is student-optimal only among stable results for the same priorities and lottery numbers; do not claim more elsewhere.
- Glow colors are tokens (`--o-quang-toi`, `--o-quang-sang`, `--o-bong`), with stronger values under the dark theme.
- `radial-gradient` sizes must not use `min()`: Chromium drops the whole declaration.
- Motion uses translate / rotate / scale with `animation-timeline: view()`; no motion under reduced motion or without support.
- Pictures: retake with `npx next build && npx vitest run --config scripts/soi/vitest.config.ts && node scripts/chup-anh-san-pham.mjs`, then build again.
- Local Chromium differs from CI's: `kiem-trang-cong` flags one sign-in sentence locally only.

## Next steps
1. Wait for PR events; fix any red job.
2. Merge when Truong asks.

## Files touched
- web/src/components/trang/VaiTro.css, web/src/app/tokens.css, web/messages/{vi,en}.json
- CHANGELOG.md, docs/ke_hoach/TIEN_DO.md

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-29 | Sonnet | TD1 and TD2 built, checked, pushed to PR 303 | waiting on CI and Truong's merge decision |
| 2026-12-29 | Sonnet | TD3 built from Truong's message with the Apple sample | waiting on CI and merge decision |
| 2026-12-29 | Sonnet | PR 303 merged; TD4 built | waiting on CI and merge decision |
