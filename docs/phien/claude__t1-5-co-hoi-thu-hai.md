# Branch handoff: claude/t1-5-co-hoi-thu-hai

> Read CLAUDE.md, then this file, then `docs/phien/T1-5_GIAO_THUC.md`.

## Feature / goal
T1-5 "Cơ hội thứ hai": extend BS2 web round 2 with scope `doi_clb` (switch on residual seats, waitlist first, frozen priority),
admin-opened in MONITORING at publication +14..+18 days. Approved by Truong 2026-12-20. Spec: `docs/phien/T1-5_GIAO_THUC.md`.
Run as a Duet: `docs/phien/T1-5_PROMPT_1_WRITER.md` + `docs/phien/T1-5_PROMPT_2_CHECKER.md`.

## Plan (written by Opus; ticked by the writer)
- [ ] L0 verify (Selective rule in main round; BS2 residual vs B6 holds / waitlisters)
- [ ] L1 residual seats for `doi_clb`
- [ ] L2 scope, window, eligibility, ly_do, guards (migration)
- [ ] L3 engine reuse + guards + label
- [ ] L4 publish transaction, waitlist cleanup, no later offers
- [ ] L5 web UI (vong-2 page, admin)
- [ ] L6 checks, CHANGELOG, TIEN_DO, PR, subscribe

## Current state (overwrite each handoff)
- Done so far: protocol, handoff and Duet prompts written by Opus. No code. An earlier coder session was stopped by Truong's request before it did anything.
- In progress: —
- Tests: —
- Open problems: —

## Decisions and gotchas (keep short)
- No survey gate; never read `khao_sat_tuan3`.
- Residual = capacity − holders − open C6 offers − B6 holds; clubs with C6-eligible waitlisters closed.
- No tenure/daily-DA variant (would touch invariant rule 2) — rejected by Truong's default.
- Kiosk `fa_vong_2` stays STB-only and untouched (control mode).
- Build on BS2 (`20261215110000_bs2_vong_2.sql`), no parallel tables/engine/pages.

## Next steps (ordered)
1. Plan step 1.

## Files touched
- docs/phien/T1-5_GIAO_THUC.md: protocol
- docs/kien_truc_10x/08_PHAN_BIEN_CO_HOI_THU_HAI.md: approved review/spec

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-20 | Opus | Branch, protocol, handoff | Truong approved defaults 1–9; 10 open |
| 2026-12-20 | Opus | Rewrote protocol onto BS2; Duet prompts | Truong: plan only, Duet codes |

## Sessions
| Role | Session id | Started |
|---|---|---|
| Writer | | |
| Checker | | |
