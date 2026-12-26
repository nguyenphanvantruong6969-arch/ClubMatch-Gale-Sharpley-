# Branch handoff: claude/sp2a-khoang-cach

## Feature / goal
SP2 (web: spacing and forms), lot A of A to D. Plan: `SP2_GIAO_THUC.md`. Coder session for Truong, 2026-12-26.

## Current state
- Done: lot A (rows do not lift, `.form-grid` gap `--s-md`, `.be-so` / `.be-vua`, one `::placeholder` rule), test `web/tests/sp2_khoang_cach.test.ts`, web 1765 tests, `kiem_nhanh` 7/7, soi before/after, `kiem-phan-ung`, `kiem-dung-yen`, `kiem-trang-cong`.
- In progress: PR, CI, merge.

## Decisions and gotchas
- Local Playwright needs `executablePath=/opt/pw-browsers/chromium` for `kiem-*` scripts (NODE_OPTIONS preload, not committed).
- `scripts/soi/chup.mjs` sometimes captures `b_gy_en` while it still shows its skeleton (height 800 vs 2379/3332): tool flake, identical HTML.

## Next steps (ordered)
1. After lot A merges: lot B on `claude/sp2b-dang-ky-truong` from newest `origin/main`.

## Session log
| Date | What was done |
|---|---|
| 2026-12-26 | Lot A coded and checked |
