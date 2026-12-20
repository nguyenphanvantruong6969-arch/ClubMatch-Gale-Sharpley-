# Branch handoff: claude/t1-5-co-hoi-thu-hai

> Read CLAUDE.md, then this file, then `docs/phien/T1-5_GIAO_THUC.md`.

## Feature / goal
T1-5 "Cơ hội thứ hai": a once-per-term, admin-toggled switch round on residual seats (waitlist first, frozen priority,
Selective only for tested ≥ floor), web only. Approved by Truong 2026-12-20. Review: `docs/kien_truc_10x/08_PHAN_BIEN_CO_HOI_THU_HAI.md`.

## Plan (written by Opus; ticked by Sonnet)
- [ ] 1. Failing tests: pure algorithm properties (Python, no DB)
- [ ] 2. `co_hoi_2.py` pure algorithm until tests pass
- [ ] 3. Migration t15 (tables, toggle, ly_do, window, apply function, RLS) + Postgres tests incl. concurrency
- [ ] 4. API route preview/apply (Python function on Vercel, like `web/api/phan_bo/chay.py`)
- [ ] 5. Student page + admin panel, vi/en messages, vitest
- [ ] 6. Checks (related tests, kiem_nhanh, web lint/typecheck/test/build), CHANGELOG, TIEN_DO
- [ ] 7. Checker subagent (size M), fix findings, PR, subscribe

## Current state (overwrite each handoff)
- Done so far: protocol + handoff written by Opus.
- In progress: —
- Tests: —
- Open problems: —

## Decisions and gotchas (keep short)
- No survey gate; never read `khao_sat_tuan3`.
- Residual = capacity − holders − open C6 offers − B6 holds; clubs with C6-eligible waitlisters closed.
- No tenure/daily-DA variant (would touch invariant rule 2) — rejected by Truong's default.
- Kiosk `fa_vong_2` stays STB-only and untouched (control mode).

## Next steps (ordered)
1. Plan step 1.

## Files touched
- docs/phien/T1-5_GIAO_THUC.md: protocol
- docs/kien_truc_10x/08_PHAN_BIEN_CO_HOI_THU_HAI.md: approved review/spec

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-20 | Opus | Branch, protocol, handoff | Truong approved defaults 1–9; 10 open |
