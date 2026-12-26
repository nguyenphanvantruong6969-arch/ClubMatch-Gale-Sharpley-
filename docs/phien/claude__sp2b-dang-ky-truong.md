# Branch handoff: claude/sp2b-dang-ky-truong

## Feature / goal
SP2 lot B (register-school in two steps). Plan: `SP2_GIAO_THUC.md` (with point 5 and B7). Stacked on `claude/sp2a-khoang-cach` (PR 200).

## Current state
- Done: lot B, checker findings fixed, tests B1 to B6 (`web/tests/sp2_don_truong.test.ts`, `sp2_trang_don_truong.test.ts`), B7 and behaviour in real Chromium (`web/scripts/kiem-trang-cong.mjs`).
- In progress: PR, CI.

## Decisions and gotchas
- Signed-in header overflows at 1024px on every page (pre-existing): lot B check looks at `main` only there; suggested as a separate task.
- "Send again" date is the first day that is allowed all day (VN time).
- Approved applications stay above the form with a tonal button (one filled button per view).
- `html` scrolls smoothly: browser checks wait 800 ms before measuring.

## Next steps (ordered)
1. Merge PR 200 first (own CI green), then merge `origin/main` here, finish this PR.
2. Lot C on `claude/sp2c-bieu-mau`, then D.

## Session log
| Date | What was done |
|---|---|
| 2026-12-26 | Lot B coded and checked locally |
