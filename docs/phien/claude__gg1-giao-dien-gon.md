# Branch handoff: claude/gg1-giao-dien-gon

GG1 + GG2 (web, UI only, no migration). Stacked: main <- BN1 (#164) <- BN2 (#166) <- this branch.

- Audit tool: `web/scripts/soi/` (build, render every page with fake data, screenshot and measure). Rules: `DESIGN.md` section 2 and 8.
- One filled button per page is tested on every scene (`web/tests/gg2_nut_mau.test.ts`).
- Wording kept on purpose: privacy, terms, consent (`dongY`, `phuHuynh.nhap.dongY`, cookie panel: versioned), `dangKy.goiY.thatLong` (draft). Truong decides.
