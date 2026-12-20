# Branch handoff: claude/bs2-vong-2

> Fresh session: read CLAUDE.md, `docs/phien/BS_GIAO_THUC.md` (§0 and §BS2), then this file. Cap 150 lines.

## Feature / goal
BS2 — vòng 2 cho học sinh chưa có CLB. Full spec: `docs/phien/BS_GIAO_THUC.md` §BS2. Size L.

## Plan (written by Opus; ticked by Sonnet)
- [x] Read §0 + §BS2 and the files it names (grep + sed ≤ 80 lines)
- [x] Lots as listed in §BS2, test first, one commit per lot
- [ ] Checks (§0), CHANGELOG entry, TIEN_DO line, merge origin/main, push, PR, subscribe

## Current state (overwrite each handoff)
- Done so far: L1 (schema, residual capacity, open/close), L2 (student form), L3 (engine run, preview, publish, student result text). Checker ran after L1, L2, L3.
- In progress: PR + CI. L4 (fairness board label) NOT done: optional; D1/cong-bang just reads `vong=1`.
- Tests: tests/test_bs2_{vong_2,hoc_sinh,xep,dong_co}.py, web/tests/vong2*.test.ts; kiem_nhanh 7/7; web lint/typecheck/test/build green.
- Open problems: checker L3 findings (stale prefs MEDIUM, membership lock LOW) are in PR #107 body under Needs Truong; not fixed per planner.  migration NOT applied to a Neon test branch (no access); Needs Truong list is in the PR body.

## Decisions and gotchas (keep short)
- Four other BS sessions run in parallel; obey the shared-file rules in §0.
- Round-2 publish = `placement_change` rows (`ly_do='vong_2'`), so C2/C5/C6 see the seat; round-1 run untouched; round-2 run has vong=2, chosen_at null (CHECK).
- STB depends on student SET + seed (`generate_stb_lottery`): round-2 engine input keeps ALL students; non-eligible get no preferences. `ghi_vong_2` rejects `vong_2_stb_lech`.
- Engine puts unplaced students into the FREE club (rank null): treated as "chưa xếp" in round 2 (out of scope, Needs Truong).
- placement_change.ly_do CHECK also contains 'vang' (D6): never drop it.
- psql tests: `python3 -m pytest` (no .venv here); use `_mo(sau=..., truoc=...)` helpers.

## Next steps (ordered)
1. Fix any checker L3 finding; merge origin/main; push; open PR; subscribe; fix red CI.

## Files touched
- web/neon/migrations/20261215110000_bs2_vong_2.sql; web/src/lib/phan_bo/{vong2,vong2_dau_vao,chay_vong2}.ts (+ chay.ts export goiPython);
  web/src/app/[locale]/{s/[org]/vong-2,a/[org]/hoc-ky/[term]/vong-2}; web/src/components/vong2; edits: ket-qua, phan-bo, cong-bang pages, notifications page, thong_bao/du_lieu.ts, portal/dieu_huong.ts, messages (bs2, thongBao.loai, thongBao.xemVong2); tests above; CHANGELOG, TIEN_DO, web.yml.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-15 | Opus | branch planned | |
| 2026-12-15 | Sonnet | L1-L3 built, checker x3, kiem_nhanh 7/7 | PR next |
