# Branch handoff: claude/bn2-diem-danh-gon

BN2 (web, size S): the club attendance page is calmer. Stacked on `claude/bn1-bao-nghi-buoi` (PR #164); merge that one first.

- Session date is the heading; rare actions are `HangGap` rows (native `<details name>`, one open per group).
- `diaDiemGoiY` must stay: TH1's test guards it. Screens: `web/scripts/soi/` (commands in its `vitest.config.ts`); `.hai-cot` for wide screens.
- No database change.
