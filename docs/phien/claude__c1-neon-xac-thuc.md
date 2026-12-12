# Branch handoff: claude/c1-neon-xac-thuc

## Feature / goal
C1 (web) of Option C (Neon + Neon Auth + Vercel + Brevo + PostHog; plan in the "ClubMatch web: proposed stack check
and build plan" Claude Doc, section 6). Make the 9 web migrations Neon-native: `auth.uid()` -> `app.uid()`,
`auth.users` -> `neon_auth."user"`, role `anon` -> `anonymous`, and check the 4 open C0 points on real Neon.
Branched from `claude/c0-neon-thu-nghiem` (draft PR #55), which sits on `claude/w4-thu-thach` (PR #52, unmerged).

## Plan
- [x] Real Neon checks (region, id type, FK to `neon_auth."user"`, `service_role` BYPASSRLS): all pass.
- [x] Base migration `20261210110000_c1_nen_xac_thuc.sql` (runs first; replaces `web/neon/00_nen_neon.sql`).
- [x] Convert the 9 migrations in place (66 / 14 / 29 replacements), reverse converter for the Supabase comparison run.
- [x] Tests: `tests/test_c1_neon.py`; RLS matrix defaults to Neon mode; CI runs Neon then Supabase.
- [x] Real Neon: base + W2 applied on test branch `c1-chay-sach`, RLS smoke test passed.
- [ ] Truong: enable the Data API (Neon Auth, no default grants) on the main Neon branch, then apply migrations.
- [ ] Neon migration runner (apply in order, tracking table) driven by a GitHub secret; not written yet.

## Current state
- Local: Neon mode 996 passed / 30 skipped (storage, item C4); Supabase mode 1030 passed; C0+C1 tests 11 passed.
- Neon test branches left in place: `c1-thu-nghiem` (br-long-boat-biuxc2qo), `c1-chay-sach` (br-patient-scene-bi7v79hu).
  Delete only with Truong's yes.
- W3/W4 migrations were not applied on real Neon (too large to paste through the Neon tool); covered by local tests.

## Decisions and gotchas
- On real Neon, schema `auth` belongs to `cloud_admin`; API roles have no USAGE on it and `neondb_owner` cannot grant
  it (GRANT is a silent no-op). So `app.uid()` is SECURITY DEFINER with `search_path = ''`. RLS must never call
  `auth.*` directly. `app.uid()` is also the single auth seam for a future provider change.
- `service_role` needs `grant service_role to <migration role> with set true, inherit false` (PG16+) before SET ROLE.
- Data API must be provisioned with add_default_grants=false; migrations grant explicitly.
- Base migration raises a clear error if `auth.uid()` or the API roles are missing (Data API not enabled).
- Once, right after enabling the Data API, `app.uid()` returned null; not reproducible. Fails closed.
- `tests/test_w2_rls.py`: `Pg.psql(..., migration=True)` for setup files; in Neon mode only test SQL is converted.
- The agent proxy blocks HTTPS to `*.neon.tech`; SQL from the agent goes through the Neon MCP `run_sql` tool.

## Next steps
1. Truong reviews the draft PR. 2. Data API on the main branch (his yes). 3. C2: sign-in with Neon Auth.

## Files touched
- web/supabase/migrations/20261210110000_c1_nen_xac_thuc.sql (new), the 9 W2-W4 migrations, web/neon/00_nen_neon.sql (deleted)
- scripts/neon/chuyen_doi.py, web/neon/tests/stub_neon.sql
- tests/test_c1_neon.py (new), tests/test_c0_neon.py, tests/test_w2_rls.py, tests/test_w4_l3.py, .github/workflows/web.yml
- CHANGELOG.md, docs/ke_hoach/TIEN_DO.md, docs/ke_hoach/CLAUDE_CHI_TIET.md, docs/ke_hoach/web/C0_KET_QUA_THU_NEON.md

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-12 | Opus | C1 built, tested locally and on a Neon test branch | rule 12 (Sonnet codes) not applied; raise with Truong |
