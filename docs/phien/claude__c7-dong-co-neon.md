# Branch handoff: claude/c7-dong-co-neon

## Feature / goal
C7 (web) of Option C: the database runs fully on Neon and the engine path gives identical results.
Branched from `claude/c6-posthog` (draft PR #61).

## Plan
- [x] Apply the 9 migrations after W2 to the Neon test branch `c1-chay-sach` (br-patient-scene-bi7v79hu), in order.
- [x] Compare the catalog with a local Postgres 16 built from the same files.
- [x] Export gate (`web/api/so_nhap/xuat.py`) asks Neon's Data API first, no apikey.
- [x] Engine identity: 3 datasets x 20 seeds against the original code.
- [x] Docs: CHANGELOG, TIEN_DO, CLAUDE_CHI_TIET (480 test files).

## Current state
- Neon test branch has all 27 public tables, 93 functions, 73 policies. Main Neon branch is untouched.
- Catalog match: columns, policies, table grants, function grants, constraints (NOT NULL rows excluded:
  PG18 stores them in pg_constraint, PG16 does not), indexes, triggers. Only diff: one comment line in
  `guard_guardian_link_update` (W2, already there since C1).
- Engine: 60 runs (3 datasets x 20 seeds) give identical `match_results` and draw numbers. CI keeps 5 seeds;
  `W0_SEEDS=...` runs more.

## Decisions and gotchas
- The agent's network proxy blocks *.neon.tech, so SQL went through the Neon MCP `run_sql`, one call per chunk:
  `do $c7$ begin execute $m$ ... $m$; end $c7$` runs many statements in one call (one transaction each).
- Migrations were minified (comments and blank space removed) only for sending; the repo files are unchanged.
- `supabase_realtime` and `storage.*` blocks are guarded by `if exists` and are no-ops on Neon, as designed.
- The Python gate mirrors TS `cauHinhTuMoiTruong`: a malformed `NEON_DATA_API_URL` is ignored (falls back to
  Supabase, or 503 if none). Always fail closed.
- The engine function itself uses a temp SQLite DB and never connects to Neon; "on Neon" means the data around it.

## Next steps
1. Truong: set `NEON_DATA_API_URL` in Vercel for all functions (Python too). Run migrations on the main Neon branch
   when merging (same order as the repo files).
2. C8: remove Supabase (Rest fallback, packages, storage policies block, env vars, xuat.py fallback, docs).

## Files touched
- web/api/so_nhap/xuat.py; tests/test_c7_xuat_neon.py (new); tests/test_w3_xuat_auth.py; tests/test_w0_dong_co_web.py
- CHANGELOG.md, docs/ke_hoach/TIEN_DO.md, docs/ke_hoach/CLAUDE_CHI_TIET.md

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-12 | Opus | C7 built, Neon test branch migrated and checked | rule 12 not applied (Truong: just code) |
