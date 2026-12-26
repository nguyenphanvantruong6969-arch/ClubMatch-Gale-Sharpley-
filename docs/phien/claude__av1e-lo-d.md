# Branch handoff: claude/av1e-lo-d

## Feature / goal
AV1 lot D (web security, OWASP ASVS 5.0): written security rules, logging, data handling, SBOM, key rotation, patch
deadlines, SSDF and ISO 27001 Annex A mapping. Rows with `lo = D` in `docs/bao_mat/ASVS_5_0.csv`. Repo is PUBLIC.
Coordinator session reviews and merges; never merge here.

## Plan
- [x] PR1: level 1 rows (2.1.1, 6.1.1, 8.1.1, 13.4.1, 15.1.1, 15.2.1)
- [x] PR2: level 2 document rows and SBOM (merged with PR1 as #218)
- [ ] PR3: level 2 rows that need code (logging, SBOM)
- [ ] PR4: level 3, SSDF and ISO 27001 mapping

## Current state
- #218 and #222 merged. Open: security event logging (16.3.x), rows stay mot_phan.
- Blocked: logging in vao/actions.ts and the code-issuing route (guard tests forbid console there); not changed.

## Decisions and gotchas
- Patch deadlines (7/14/90 days) and monthly updates are defaults; Truong can change them.
- Authorization facts come from a local Postgres with all migrations (temporary test reusing fixture `pg`).
- Do not touch app.uid(), web/src/lib/db/rest.ts, web/src/lib/passkey, membership session triggers (PR 216).

## Next steps
1. CI green, message the coordinator.
2. PR4: level 3, SSDF and ISO 27001 mapping.

## Files touched
- docs/bao_mat/{KIEM_DU_LIEU,XAC_THUC,PHAN_QUYEN,THU_VIEN}.md, ASVS_5_0.csv, CHUAN.md
- .github/workflows/web.yml, web/scripts/check-bundle-secrets.mjs, tests/test_av1_{asvs,tai_lieu}.py

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-26 | Sonnet | PR1 level 1 | |
| 2026-12-26 | Sonnet | #218 merged; opened the next small PR | |
| 2026-12-26 | Sonnet | security event log PR | |
