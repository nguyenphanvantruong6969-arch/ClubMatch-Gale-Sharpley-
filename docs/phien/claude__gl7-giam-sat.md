# Branch handoff: claude/gl7-giam-sat (GL go-live audit, session B: GL5, GL6, GL7)

## Feature / goal
Truong asked (2026-12-25) for two sessions to finish the web go-live audit (`docs/ke_hoach/web/GL_KE_HOACH_GO_LIVE.md`).
Session B owns GL5, GL6, GL7, one PR each, left unmerged for Truong. Session A has GL3/GL4/GL8.
Coordinator session: session_01YVAyu3hYvu2heGo7r9wHMX (report with `send_message`). Reply to Truong in Vietnamese.
Limits: production Neon and site are read only; no merging; no subscribing to #177/#180; no deleting Neon branches.

## Plan
- [x] GL5 allocation parity + concurrency: PR #182 (branch claude/gl5-khop-ket-qua)
- [x] GL6 load: PR #184 (branch claude/gl6-tai, stacked on #182)
- [x] GL7 monitoring + rollback: PR #185 (this branch, base main)
- [ ] Drive #184 and #185 to green (subscribed to #182, #184, #185)

## Current state (overwrite each handoff)
- Done: all three PRs open, coordinator told after each, final Vietnamese summary given to Truong.
- #182: head 74eb656, CI 45/45 green, mergeable clean (main already merged in).
- #184: head b9bc471, CI was running. #185: head 7648936 (+ this handoff commit), CI was running.
- Nothing half-finished. Tests last run: web suite all green on each branch; full rls list 2556 passed on GL5.
- Open: none. Findings and unchecked items are in `docs/ke_hoach/web/GL{5,6,7}_*.md`.

## Decisions and gotchas
- Neon is at its branch limit (10/10): `thu-gl-b` could not be created; migrations tested on local Postgres 16 only.
- Load numbers are SIMULATED, local: `web/scripts/tai/chay.sh` (needs `dockerd` started by hand for PostgREST).
- No RLS policy rewrite (admin preference read ~2 s, documented in GL6).
- #182/#184/#185 all append to CHANGELOG.md and TIEN_DO.md: whoever merges later needs a merge of origin/main
  (keep both entries).

## Next steps (ordered)
1. On CI events for #184/#185: fix red; after Truong merges one, merge origin/main into the others if "dirty".
2. Needs Truong: migrations 20261227100000 (GL5) and 20261227110000 (GL6) on production Neon; PostHog error
   alert; CRON_SECRET / THONG_BAO_BAT / Brevo keys; Vercel rollback drill; PostHog cookieless server hash mode.

## Files touched
- See each PR; this branch: cron route, `.github/workflows/{thong-bao,kiem-song}.yml`,
  `docs/huong_dan/QUAY_LUI_VERCEL.md`, `docs/ke_hoach/web/GL7_GIAM_SAT.md`, `web/tests/gl7_giam_sat.test.ts`.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Sonnet | GL5, GL6, GL7 audited and fixed; PRs #182, #184, #185 | handoff written; #184/#185 CI pending |
