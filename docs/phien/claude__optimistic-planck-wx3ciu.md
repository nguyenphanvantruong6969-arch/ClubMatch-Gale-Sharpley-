# Branch handoff: claude/optimistic-planck-wx3ciu

## Feature / goal
NM1: neutral grey ground, ink buttons, clay only on the logo. NM2: "Gợi ý chỉ tiêu" page redrawn. NM3: school admin home per Truong's red-pen marks. NM4: one alignment line per column on every page (rule 21, `kiem-thang-hang.mjs` in CI), no restating lines around titles; NT1 merged from main with an ink tint. NM1 to NM5 merged (PR 309). NM6: dates DD/MM/YYYY everywhere, own date field `ONgay`, more small lines removed. Provisional codes.

## Current state
- Done: all three, with tests, DESIGN.md (section 2, rule 20), CHANGELOG, TIEN_DO.
- Tests: `cd web && npx vitest run`; after `npx next build` also the `scripts/soi` render and the `kiem-*` / `so-khung-cho` scripts.
- Local only: `kiem-trang-cong.mjs` reports a spare line at 360 px on /dang-nhap here, also on origin/main 89a168f; CI is green there.

## Decisions and gotchas
- All steps on the suggestion page are visible: a fold for step 6+ would be a fold inside a fold (L25).
- Term links on the admin home have no icon, so they are underlined (rule 16).
- After changing the admin home layout, rebuild and run `scripts/rut-khung-cho.mjs`.

## Next steps
1. CI green, then merge (standing permission).
