# Branch handoff: claude/av1d-dong-phien

## Feature / goal
AV1 (web security, ASVS 7.4.2): end all sign-in sessions when a person has no active membership left. Public repo.

## State
- From main after #214. One migration (20261229120000), NOT run on main Neon: needs Truong. The app does not call it,
  so merging the PR before or after running it breaks nothing.
- Related Postgres tests: 489 passed before the main merge.

## Next
- Handle CI and review on the PR. Then lot D (see docs/phien/AV1_GIAO_THUC.md, CSV rows with lo = D).
- Do not change app.uid() or web/src/lib/db/rest.ts (PK1 owns them). Never merge. Older handoff: claude__av1c-phien.md.
