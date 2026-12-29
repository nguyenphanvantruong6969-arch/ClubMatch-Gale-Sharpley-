# Branch handoff: claude/serene-shannon-x2mf2j

> A fresh session reads CLAUDE.md, then THIS file.

## Feature / goal
PR 303 (web only). TD1: English demos use English names. TD2: intro and product pictures on the landing page. TD3 (Truong, 2026-12-29, with an apple.com/vn Watch tile as the sample): minimal landing with four role tiles, English data in English pictures, a sign-up tab, demos on the "Chạy thử" page. TD1 to TD3 are temporary codes.

## Plan
- [x] TD1, TD2 (CI green on 7fe6645)
- [x] TD3 code, unit tests, lint, typecheck
- [x] TD3 pushed (0a95a46); closing link to the demo and logo integrated into the hero (Truong, same day)
- [ ] CI green on the newest head
- [ ] Merge: only if Truong says so (asked, no answer yet)

## Decisions and gotchas
- Sample data keeps Vietnamese names; the display layer swaps them (`web/src/lib/demo/ten.ts`); English pictures swap them at capture time (`web/scripts/anh_du_lieu_en.mjs`, which fails if Vietnamese is left in frame). A real school's data stays as typed.
- Pictures: PNG directly in `web/public/` (`av1b2_bao_mat.test.ts`). Retake: `npx next build && npx vitest run --config scripts/soi/vitest.config.ts && node scripts/chup-anh-san-pham.mjs`, then build again.
- Pictures are screenshots with simulated data, not photographs.
- Landing has one button (personal code); sign in / sign up live in the header. Tiles have no buttons on purpose.
- Sign-up is the same form as sign-in (`/sign-in?che=dang-ky`): the account is created on the first confirmed code.
- Benefit cards moved to "Cách hoạt động"; demos moved to "Chạy thử" below the step-by-step demo (BT11 needs its first control on the first screen).
- Button colours and press feedback unchanged (PM1, PX28).
- From 64rem the hero is two columns (text left, logo right) on one background; this replaces the VL2 centred stage on wide screens only.
- Local Chromium differs from CI's: run `.mjs` checks from a temp copy with `executablePath: '/opt/pw-browsers/chromium'`, then delete the copy.

## Next steps
1. Push, wait for PR events, fix any red job.
2. Merge when Truong asks.

## Files touched
- TD1: web/src/lib/demo/ten.ts, components/trang/*Demo.tsx, components/demo/DemoClient.tsx
- TD2/TD3: see CHANGELOG.md entries

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-29 | Sonnet | TD1 and TD2 built, checked, pushed to PR 303 | waiting on CI and Truong's merge decision |
| 2026-12-29 | Sonnet | TD3 built from Truong's message with the Apple sample | waiting on CI and merge decision |
