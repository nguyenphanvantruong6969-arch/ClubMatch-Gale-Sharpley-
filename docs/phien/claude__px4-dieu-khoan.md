# Branch handoff: claude/px4-dieu-khoan

> Read CLAUDE.md, then `docs/phien/PX_GIAO_THUC.md` (§0 answers are final), then this file.

## Feature / goal
Session B of the PX polish plan: PX4 legal pages → PX3 copy pass. Later items in this session are stacked branches created from this one.

## Plan (written by Opus; ticked by Sonnet)
- [x] PX0: append the legal/copy section to docs/ke_hoach/ux/PX_QUET_PR.md (create it if A has not yet)
- [x] PX4: verify licence of basecamp/policies; verify current VN personal-data law text by web search
- [x] PX4: rewrite terms + privacy (vi + en), credit line, placeholders, PostHog line fixed; tests; PR + subscribe
- [ ] PX3 (branch claude/px3-loi-van from PX4): glossary + copy pass of messages/*.json; PR + subscribe

## Current state (overwrite each handoff)
- Done so far: PX0 (legal/copy section), PX4 content + ProsePage + test + CHANGELOG + TIEN_DO. Licence verified CC BY 4.0 (LICENSE.md). Law 91/2025/QH15: only Điều 2.7, 3.3, 4.1, 9, 10.2, 11.1, 14, 20, 23, 24 verified verbatim; Điều 38/39 and guiding decrees NOT verified (PDF too large for fetch).
- In progress: —
- Tests: web vitest 771 pass, lint, typecheck, next build, kiem_nhanh 7/7.
- Open problems: —

## Decisions and gotchas (keep short)
- Colours fixed (DESIGN.md). No pushes to PR branches #104–#120. Do not merge; leave PRs ready.

## Next steps (ordered)
1. Push PX4 + PR + subscribe. 2. Branch claude/px3-loi-van from PX4, glossary + copy pass.

## Files touched
- web/messages/{vi,en}.json (privacy, terms), web/src/components/ProsePage.tsx, web/tests/dieu_khoan.test.ts, CHANGELOG.md, docs/ke_hoach/TIEN_DO.md, docs/ke_hoach/ux/PX_QUET_PR.md
- docs/phien/PX_GIAO_THUC.md: plan

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-20 | Opus (planner) | protocol, registry, branches | |
| 2026-12-20 | Sonnet | PX4 done locally | PostHog consent gate is session A's PX1; text says 'after consent' |
