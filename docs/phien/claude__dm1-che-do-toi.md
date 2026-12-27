# Branch handoff: claude/dm1-che-do-toi

## Feature / goal
DM1: raise dark mode to the quality of light mode. Brief: `docs/phien/DM1_GIAO_THUC.md`. Truong added (2026-12-27): make the home hero logo easier to read. PR #236.

## Plan
- [x] Measure the real pages, choose and try the colours (Opus)
- [x] Tests first, then tokens, roles, `DESIGN.md`, checks, PR (Sonnet)
- [x] Hero logo follow-up (3 rounds)
- [ ] Truong approves; merge

## Current state
- PR #236 open, not merged. CI green on 67d18f9; this handoff commit reruns it.
- Latest hero version (67d18f9): bright clay disc (`--brand`) in both themes, light word boxes with a 2px ink edge, 16px, chosen club an ink box. Waiting for Truong's verdict.
- Planner session (session_01YVAytyv6dMyMeJSyZ1GMBY) was told about CI green on a297b46.
- No check-in is scheduled (stopped after the first empty one); PR events still wake the session.

## Next steps
1. Wait for Truong. Merge only on their own message; first check CI green and no conflict with `main`.
2. If `main` conflicts: merge `origin/main` (no rebase), keep both sides in `CHANGELOG.md` / `TIEN_DO.md`, run web tests, push once.

## Decisions
- Truong: keep the cute orange; contrast goes to the word boxes, not the disc. A darker or softer disc was rejected ("does not look positive").
- The bright disc in dark exceeds L8's L* 35 limit: Truong's choice, noted in `DESIGN.md`.
- Extra roles beyond the brief: `--noi`, `--khung`, `--logo-*`.
- DM1 entry in `CHANGELOG.md` sits below the newer entries on purpose, to avoid repeat conflicts.
- `gg2_nut_mau` and `pm2` tests pinned old values the brief changes; updated, no threshold loosened.
- PR body: the GitHub write path adds backticks around URLs, so pictures are named by path in `docs/phien/dm1_anh/`.

## Files touched
`web/src/app/{tokens,globals,ui,motion}.css`, `web/src/components/trang/{KhoiHinh,LogoLon,KhungCho,MoPhong}.css`, `CaTruongDemo.tsx`,
`web/tests/{px2_che_do_toi,gg2_nut_mau,pm2_trang_sau_dang_nhap}.test.ts`, `DESIGN.md`, `CHANGELOG.md`, `docs/ke_hoach/TIEN_DO.md`, `docs/phien/dm1_anh/`.

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-26 | Opus | Brief and colour draft | Draft tried on 10 pages by injected stylesheet |
| 2026-12-26 | Sonnet | DM1 code, tests, docs, screenshots, PR #236 | `gg2` and `pm2` updated |
| 2026-12-27 | Sonnet | Merged main several times; hero logo follow-up | Screenshot scripts were in the scratchpad |
