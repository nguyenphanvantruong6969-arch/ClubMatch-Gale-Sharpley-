# Branch handoff: claude/av1e-lo-d

## Feature / goal
AV1 lot D (web security, OWASP ASVS 5.0): written security rules, logging, data handling, SBOM, key rotation, patch
deadlines, SSDF and ISO 27001 Annex A mapping. Rows with `lo = D` in `docs/bao_mat/ASVS_5_0.csv`. Repo is PUBLIC.
Coordinator session reviews and merges; never merge here.

## Plan
- [x] PR1: level 1 rows (2.1.1, 6.1.1, 8.1.1, 13.4.1, 15.1.1, 15.2.1)
- [ ] PR2: level 2 rows that need documents only (2.1.x, 6.1.x, 7.x, 8.1.2, 11.1.x, 13.1.1, 14.1.x, 15.1.x, 16.1.1)
- [ ] PR3: level 2 rows that need code (logging, SBOM)
- [ ] PR4: level 3, SSDF and ISO 27001 mapping

## Current state
- PR1 opened from this branch.
- Small-PR branches after PR1 merges: restart from origin/main.

## Decisions and gotchas
- Patch deadlines (7/14/90 days) and monthly updates are defaults; Truong can change them.
- Authorization facts come from a local Postgres with all migrations (temporary test reusing fixture `pg`).
- Do not touch app.uid(), web/src/lib/db/rest.ts, web/src/lib/passkey, membership session triggers (PR 216).

## Next steps
1. CI green on PR1, message the coordinator.

## Files touched
- docs/bao_mat/{KIEM_DU_LIEU,XAC_THUC,PHAN_QUYEN,THU_VIEN}.md, ASVS_5_0.csv, CHUAN.md
- .github/workflows/web.yml, web/scripts/check-bundle-secrets.mjs, tests/test_av1_{asvs,tai_lieu}.py

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-26 | Sonnet | PR1 level 1 | |
