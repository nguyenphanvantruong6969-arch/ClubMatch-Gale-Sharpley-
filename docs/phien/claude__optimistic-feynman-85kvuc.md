# Branch handoff: claude/optimistic-feynman-85kvuc

> Read CLAUDE.md, then this file.

## Feature / goal
UI/UX audit of ClubMatch web (30/12/2026) and its fixes. Items AU1 (Phase 1) and AU2 (Phases 2 and 3), temporary codes.
Report: `docs/audit_ui_2026-12-30/BAO_CAO.md` (corrections at the end). Screens use SIMULATED data.

## Plan
- [x] Audit report with screenshots
- [x] AU1: PR 314, merged into main (Truong asked)
- [x] AU2: code, tests, local UI checks, PR 315 opened and subscribed
- [x] PR 315 green
- [ ] AU3 (remove helper text, hierarchy, smooth tabs) pushed to PR 315; CI, then report (merge needs Truong's yes)

## Current state
- Done so far: everything above. Branch was restarted from origin/main after PR 314 merged.
- In progress: waiting for CI on PR 315 (this handoff commit restarts it). Check-in trigger trig_01LANrphPfLSE2kbzJCf8atj.
- Tests (before this docs commit): web vitest 2543 passed, typecheck, lint, kiem_nhanh 7/7, skeleton 126/126,
  alignment, max-four-presses, font-scale and VI/EN position checks all clean.
- CI job "Kiem bang trinh duyet (2/3)" failed on PR 315 and also on main (bce5f85, 699e7ab): sign-in at 320 px,
  the 300px Turnstile box widened the form. Fixed here with minmax(0,1fr) columns; waiting for the new CI run.
- Open problems: none other.

## Decisions and gotchas
- Buttons stay ink (Truong: "Giữ mực"); progress bars stay moss green.
- Audit items NOT done because they contradict earlier decisions: centred teacher block on phones (NT3),
  three action styles on teacher card (design laws), icon picker always open (BT17), no new words on the
  side bar button (LG14, tooltip uses the existing name), no extra folds in the term page rail (L25).
- V2 changed the "can remind again at" line from red to secondary text; NM15 may have meant it red (told Truong).
- `kiem-dung-yen.mjs` needs `next start` and `executablePath: /opt/pw-browsers/chromium` locally (temporary copy).
- The soi harness renders page bodies only; header and side bar need a temporary scene to be seen.

## Next steps
1. On CI result for PR 315: fix red, or report green and ask whether to merge.
2. After merge: unsubscribe, delete the check-in trigger.

## Files touched
- web/src/lib/{ti_le,ten_lop}.ts: shared percentage and class-name sort
- web/src pages (tien-do, phan-bo, term, lop, ket-qua, admin home), KhungBen, BangLop, DiemDanhCuaEm, globals.css, messages
- web/tests/{au1_phase1,au2_phase23}.test.ts (+ updated expectations in ux1_thuat_si, nm2)
- docs/audit_ui_2026-12-30/, CHANGELOG.md, docs/ke_hoach/{SO_DANG_KY_33_MUC,TIEN_DO}.md

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-31 | Sonnet | Audit, AU1 merged (PR 314), AU2 opened (PR 315) | waiting CI |
| 2026-12-31 | Sonnet | AU3 pushed to PR 315 | waiting CI |
| 2026-12-31 | Sonnet | Redesigned quota suggestion page, pushed to PR 315 | waiting CI, merge needs Truong |
| 2026-12-31 | Sonnet | AU3 batch 2 (result and term pages), pushed to PR 315 | kept "Đang mở." (NH4 guard tests); merge needs Truong |
| 2026-12-31 | Sonnet | AU3 batch 3 (wordiest pages), pushed to PR 315 | legal texts untouched; merge needs Truong |
| 2026-12-31 | Sonnet | Simplified self-check page, pushed to PR 315 | merge needs Truong |
