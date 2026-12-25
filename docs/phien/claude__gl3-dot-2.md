# Branch handoff: claude/gl3-dot-2

## Feature / goal
GL3 lot 2 (Truong 2026-12-25, session A of the go-live audit). Stacked on PR #180. Then GL4 (`claude/gl4-luong-chinh`) and GL8 (`claude/gl8-giao-dien`).

## Current state
- Done: 177 definer functions + server actions + routes read; OTP limits measured on branch md4a-thu; PA break-glass fix + test; findings `docs/ke_hoach/web/GL3_DOT_2_HAM_VA_DANG_NHAP.md`.
- Needs Truong: run migration 20261226130000 on production; Neon at 10/10 branches.
- Noted for GL4: `nhapAction` (thanh-vien/actions.ts) rebuilds rows without `vai_tro` — check whether teachers can be imported from the web.
