# Branch handoff: claude/av1-sha256-hat-giong

## Feature / goal
AV1-SHA: remove md5 from the lottery seed expression, then run migration av1_sha256 (Truong approved 2026-12-26). Base: claude/av1b-ma-cau-hinh (PR #204).

## Plan
- [x] K4 pins the new expression (seen red), SQL changed, rollback file
- [x] Trial on temporary branch br-bold-block-bia5dyiw (expires 2026-12-27): all checks passed; term_lottery is empty (0 rows)
- [ ] PR, message the coordinating session, wait for its SQL review
- [ ] Run on main Neon, ASVS 11.4.1 -> dat (and CHUAN.md counts), CHANGELOG line

## Gotchas
- Rollback SQL sits in docs/phien/ because tests apply every file in web/neon/migrations/.
