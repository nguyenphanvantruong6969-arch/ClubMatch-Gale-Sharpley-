# Branch handoff: claude/gl3-phan-quyen-cung-truong

## Feature / goal
GL go-live audit of the web app, items GL1–GL8. Plan + baseline numbers: `docs/ke_hoach/web/GL_KE_HOACH_GO_LIVE.md`.
Truong's choices (2026-12-25): that order; fix as found, one PR per part; first opening for one class / small group;
as fast as quality allows; Claude runs it alone. GL3 findings: `docs/ke_hoach/web/GL3_PHAN_QUYEN_DANG_NHAP.md`.
This branch holds GL3 (permissions) stacked on GL1 (branch `claude/funny-dirac-yawp7u`, PR #177).

## Plan
- [x] GL1 fix /notifications crash + plan (PR #177)
- [x] GL3 close public engine endpoint, same-school access tests, auth-config review (PR #180, stacked on #177)
- [ ] GL2 backup + restore drill  — BLOCKED on Truong: set GitHub secrets NEON_BACKUP_DATABASE_URL, BACKUP_PASSPHRASE
- [ ] GL4 main flow per role · GL5 allocation parity web vs kiosk · GL6 load · GL7 monitoring/rollback · GL8 UI

## Current state (overwrite each handoff)
- PR #177 (claude/funny-dirac-yawp7u, head 53cb1a7): GL1. CI GREEN (45/45). mergeable_state flaps to "dirty" because main keeps advancing (PR #179 SL1, #178 NN2) and they append to the same doc files (CHANGELOG, TIEN_DO). Only doc-append conflicts; product code does not conflict. DECISION: stop chasing main; resolve the doc conflict at actual merge time, not repeatedly (each re-merge+push restarts ~40min CI).
- PR #180 (this branch, head 80cb07e): GL3 stacked on #177. CI GREEN (41/41), mergeable=clean. One NN1 playwright case (privacy page text compare) failed once as a FLAKE; confirmed by one allowed re-run passing, and by #177/main passing identical privacy/NN1 code.
- HANDED OFF: another Claude session took over the PR-activity subscriptions for #177 and #180 at ~09:04Z; their events no longer reach THIS session. Do NOT re-subscribe (that steals events back) unless Truong asks. That session (or Truong) now drives the merge.
- NOT MERGED. Auto-merge check-in deleted earlier. Do NOT merge without Truong's typed go-ahead (he grew cautious after a mid-session Opus 5.6->4.8 fallback; later switched session back to 5.6 via /model, though per-turn serving can still fall back).
- Overlap finding: SL1 (#179, already on main) fixed the SAME /notifications crash at Button.tsx. GL1 is not redundant: its value is the broad server-handler test (catches the whole class, not just that button); the NutGui page change is optional (adds a spinner). Offered Truong the option to trim #177 to just the test.
- All GL1/GL3 diffs re-reviewed line by line and re-verified on the merged tree: typecheck, lint, 71 related web tests green.


## Next steps (ordered)
1. WAIT for Truong's typed merge go-ahead. At merge: git merge origin/main into #177, resolve doc-append conflicts (keep both), push, then merge #177 to main, then #180. CI must be green, no non-doc conflict.
2. GL2 backup: blocked on Truong setting GitHub secrets NEON_BACKUP_DATABASE_URL + BACKUP_PASSPHRASE (guided; he chose to do this first but then pivoted to the model question). After set, run sao-luu.yml, confirm green, record restore drill.
3. GL3 Neon Console config items (Truong-only): Allow Localhost off, own Google OAuth, own SMTP, app name. See GL3_PHAN_QUYEN_DANG_NHAP.md.
4. GL4 main flow per role; GL5 parity; GL6 load; GL7 monitoring/rollback; GL8 UI.


## Files touched (this branch, beyond the GL1 merge)
- web/api/engine/run.py: close HTTP POST unless W0_DO_SPIKE=1
- web/src/i18n/config.ts, web/src/lib/thong_bao/{email,push}.ts: fallback site url
- tests/test_gl3_cung_truong.py, tests/test_gl3_cong_dong_co.py, web/tests/gl3_dia_chi.test.ts: new
- tests/test_w0_dong_co_web.py: set W0_DO_SPIKE in the handler test
- .github/workflows/web.yml: add test_gl3_cung_truong.py to the rls job
- docs/ke_hoach/web/{GL_KE_HOACH_GO_LIVE,GL3_PHAN_QUYEN_DANG_NHAP}.md, CHANGELOG.md, TIEN_DO.md

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Opus | Baseline audit (read only), GL1 (PR #177), GL3 (PR #180) | backups failing: 2 missing secrets |
| 2026-12-25 | Opus | GL3 auth review: no hole; config findings doc | Neon Console items Truong-only |
| 2026-12-25 | Opus | Fixed CodeQL ReDoS in gl1 test on both PRs; merged GL1 fix into #180 | CI re-running; check-in armed ~04:36Z |
| 2026-12-25 | 4.8→5.6 | Re-reviewed both PRs under scrutiny (all diffs correct); cancelled auto-merge per Truong; awaiting merge go-ahead | Truong switched model back to 5.6 |
| 2026-12-25 | 5.6/4.8 | Merged main (SL1,NN2) into both PRs, resolved doc+web.yml conflicts; re-run cleared a flaky NN1 privacy check; both PRs green; stopped chasing main; awaiting merge go-ahead | model flapped 5.6<->4.8 |
| 2026-12-25 | 5.6 | Both PRs green on latest heads; another session took over #177/#180 subscriptions; this session stood down from tracking them. Remaining GL work (GL2 secrets, GL4-8) still open if Truong wants it here. |
