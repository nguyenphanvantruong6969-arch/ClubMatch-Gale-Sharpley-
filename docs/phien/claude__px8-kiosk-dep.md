# Branch handoff: claude/px8-kiosk-dep

> Read CLAUDE.md, then `docs/phien/PX_GIAO_THUC.md` (§0 answers are final), then this file.

## Feature / goal
Session D of the PX polish plan: PX8 kiosk UI polish. Later items in this session are stacked branches created from this one.

## Plan (written by Opus; ticked by Sonnet)
- [x] PX0: append kiosk-related notes (none of #104–#120 touch the kiosk UI unless the scan shows it)
- [x] PX8: token alignment, buttons/spacing, focus, transitions (style.css, index.html, js/); i18n via i18n.js
- [x] PX8: Chromium kiosk tests + kiem_nhanh 7/7; screenshots ≤ 3; PR + subscribe

## Current state (overwrite each handoff)
- Done so far: PX8 (style.css only): token --sp/--dur/--focus, radius + transition + focus-ring unified, tests/test_giao_dien_px8.py (14 pass), related 119 pass, kiem_nhanh 7/7. CHANGELOG + TIEN_DO written.
- In progress: PR open + subscribe_pr_activity; fix red CI if any.
- Tests: pytest px8 + ux2_* + browser_host + bat_bien_may green locally. Full suite left to CI.
- Open problems: none PR-blocking. No screenshots taken (CSS-equivalent change).

## Decisions and gotchas (keep short)
- Kiosk palette (ink/gold/moss) differs from web (clay/paper); kept kiosk colours (Truong: keep the colours). Only non-colour tokens aligned.
- No #104–#120 PR touches kiosk files (gh api check) → PX0 kiosk note: nothing to adopt.
- Colours fixed (DESIGN.md). No pushes to PR branches #104–#120. Do not merge; leave PRs ready.

## Next steps (ordered)
1. Watch CI via PR events; fix red. Do not merge.

## Files touched
- docs/phien/PX_GIAO_THUC.md: plan
- style.css, tests/test_giao_dien_px8.py, CHANGELOG.md, docs/ke_hoach/TIEN_DO.md, SO_DANG_KY_33_MUC.md

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-20 | Opus (planner) | protocol, registry, branches | |
| 2026-12-20 | Sonnet (coder D) | PX8 CSS tokens/focus/transitions + tests | PR opened after this row |
| 2026-12-20 | Sonnet (coder D) | Lô 2 (planner yêu cầu): khung/nút/bảng/rỗng + ảnh trước/sau + checker (3 MEDIUM đã sửa); 1299 test giao diện đạt | cùng PR #122 |
| 2026-12-21 | Sonnet (coder D) | Lô 3 (planner yêu cầu): thanh Kết quả một hàng, banner theo mức độ, ẩn cột Lớp rỗng, ô lọc có nhãn, Quản lý form một hàng; ảnh làm lại (1440×900); checker không có phát hiện chặn | Viền đậm «Gợi ý» giữ vì test CT1 khoá → Needs Truong |
