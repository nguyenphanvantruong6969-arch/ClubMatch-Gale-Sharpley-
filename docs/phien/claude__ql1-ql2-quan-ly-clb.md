# Branch handoff: claude/ql1-ql2-quan-ly-clb

## Feature / goal
QL1 (club status page) and QL2 (club record across terms, handover notes) on the web app. Protocol: `docs/phien/QL_GIAO_THUC.md`.
Truong approved the direction and asked for a Sonnet session to build it on 2026-12-23.

## Plan (written by Opus; ticked by Sonnet)
- [x] QL1 tests, migration, page, checker
- [x] QL2 tests, migration, pages, checker
- [x] CHANGELOG, TIEN_DO, registry; PR #156; CI green on 46dba98; not merged

## Current state (overwrite each handoff)
- PR #156 open and not merged. All 45 checks green on 46dba98 (includes the design audit commit pushed by the planning session).
- Screenshots of the new design sent to Truong (mock data, rendered from real code and CSS).
- Session is subscribed to PR activity.

## Decisions and gotchas (keep short)
- `club` is per term; QL2 links terms through `club.goc_id` (`club_goc`).
- Attendance, notes and history never feed priority (rule 2).
- No middle-dot separators in new text (Truong, 2026-12-23).
- Layout from 46dba98 stays: HangClb rows, reasons as sentences, no gold chips.
- Full list of defaults is in the PR body.

## Next steps (ordered)
1. Truong reviews PR #156. Do not merge without their say.
2. Truong runs migrations 20261223100000 then 20261223110000 on Neon before the web code goes live.
3. Offered, awaiting answer: make "Xoá" on a note as light as "Sửa" (record page).

## Files touched
- web/neon/migrations/20261223100000_ql1_tinh_hinh_clb.sql, 20261223110000_ql2_ho_so_clb.sql
- web/src: tinh-hinh-clb and ho-so-clb pages, components/ho_so/, lib/phan_bo/{tinh_hinh,ho_so}.ts
- tests/test_ql1_tinh_hinh_clb.py, test_ql2_ho_so_clb.py, test_bm2_quet_definer.py; web/tests/ql{1,2}_*.test.ts

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-23 | Opus | Plan and protocol | |
| 2026-12-23 | Sonnet | QL1 and QL2 built, checked by read-only subagent | see PR body for defaults |
| 2026-12-23 | Opus | Design audit and rewrite of both pages (Truong asked) | viewed in Chromium with mock data, light / dark, 1280 / 360 |
| 2026-12-23 | Sonnet | CI green on 46dba98, new screenshots sent, handoff updated | waiting on Truong |
