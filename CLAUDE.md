# CLAUDE.md — RB-DA club allocation kiosk + ClubMatch web

**Reply to Truong in Vietnamese.** Keep identifiers exactly as in the code.

## Project
Offline Windows kiosk (Python 3.11, SQLite `app.db`, HTML/JS UI in pywebview) allocating ~800 students to ~20 clubs; a student's science-research project. Algorithm RB-DA: student-proposing Deferred Acceptance (Gale–Shapley) + two-pass soft reserves (Kominers & Sönmez 2016) + single tie-breaking (STB) + two-tier priority (tested: −score then STB; untested: STB). Core: `rbda_priority_pipeline.py`; UI↔backend: `api*.py`.
Web app (Next.js in `web/`): Neon Postgres + Neon Auth, Vercel (+ Blob), Brevo, PostHog; migrations `web/neon/migrations/`; CI `.github/workflows/web.yml`.

## Autonomy (Truong, 2026-12-12: "I want you to not ask any more question but just code.")
Truong is usually away. A turn that ends on a question stalls the work for hours.
- Keep working until **Done** (below). Do not end a turn with "should I…?", "want me to…?" or a plan waiting for approval, unless the brief explicitly asks for a plan first.
- A fork you can undo (names, layout, test file, which common library, lot order): pick the safer default, list it under "Defaults I chose" in the PR body, continue.
- Ask Truong only for: accounts or sign-ups, secrets/keys, money; destructive DB ops on the main Neon branch (DROP, TRUNCATE, DELETE/UPDATE without WHERE, branch/project delete, reset, restore); force-push or history rewrite of a shared branch; changing an invariant or a guard test. Even then: finish every unblocked item first, write the question under "Needs Truong" (PR body + branch file), ask ONCE with all questions together, keep working on what is not blocked.
- A blocked item (rule 6) is skipped and logged as "Needs Truong: <reason>"; it never stops the whole task.
- Merge on green only where the brief or Truong's own message says so; otherwise leave the PR ready, report, and start the next item (stacked branches allowed).

## Checks (CI enforces all of these; run them before saying "done")
- Related tests only: `./.venv/bin/python -m pytest -q <files>` (full suite ~22 min; CI runs it). Related = the item's tests + every `tests/` file that greps for an identifier you changed.
- `python .claude/skills/soat-ma/scripts/kiem_nhanh.py --co-so origin/main --so-seed 20` — byte-identical default results, append-only logs, i18n, ruff.
- `tests/test_bat_bien_may.py` guards priority inputs, `hash()`, `run_history` triggers, CSV headers. Never weaken a guard test to make it pass: if the task needs it changed, it is a blocked item.
- Product code changed ⇒ `CHANGELOG.md` entry (item code, files, tests); CI fails otherwise.
- Web: `cd web && npm ci && npm run lint && npm run typecheck && npm test && npx next build`. The RLS matrix (`tests/test_w*_rls.py`, `tests/test_c*_neon.py`) needs Postgres; CI job `rls` runs it.

## Done = all five
1. Checks pass. 2. Committed and pushed to a `claude/…` branch. 3. PR open, body: Before/After, "Defaults I chose", "Needs Truong". 4. `subscribe_pr_activity` on it. 5. CI green — you fix red yourself; then merge if the merge rule allows, else report.

## CI
- Never poll, `sleep` or schedule wake-ups to watch CI. After push + subscribe, end the turn only when nothing else is left: results arrive as PR events and wake you. No PR-event tool: check at most every 20 min, 3 times, then report.
- One push per batch of fixes: a push cancels the branch's running CI. CI runs only what the changed files need (`.github/pham_vi_ci.py`); a PR that touches kiosk code runs the full suite, so keep web and kiosk changes in separate PRs.
- Vercel (100 deployments a day, free plan): `claude/…` branches get no preview. Name the branch `claude/xem-…` only when a live preview is really needed; otherwise check in local Chromium.
- Red: read only failing jobs (log tail ≤ 100 lines), group by root cause, reproduce with related tests, fix the cause. Max 3 rounds per failure, then "Needs Truong" and continue other work. Never skip/xfail/loosen a test, push empty commits or close/reopen to retrigger.

## Design laws (Truong, 2026-12-23: never forget them)
Before any change to web UI, CSS or copy: read `DESIGN.md` section 8 and finish its checklist, including looking at the real page in Chromium at 360 and 1280 px. In short: stable alignment, few colors, one highlight per view, comfortable spacing, positive wording, few rounded boxes, answered prompts disappear. Never weaken `web/tests/px24_luat_thiet_ke.test.ts`.

## Judgment rules (no check can catch these)
1. Every new parameter defaults to the old behaviour.
2. Priority must never depend on preference rank or a previous run's outcome (anti-endogeneity, strategy-proofness) — not in `compute_club_priority`, not upstream via scores or flags. Only exception: default medals may come from rank order at the registration layer when every student can override them (FA-DAA D2).
3. Pipeline: backup → validate → lock STB → solve → verify → write in ONE transaction → export.
4. Errors: `{ok, data, errors}`, messages only in `i18n_errors.py`, then `python tao_i18n_js.py`.
5. A new choice function must pass substitutability and the law of aggregate demand, or be labelled "không bảo đảm ổn định".
6. Blocked item (skip + "Needs Truong", see Autonomy): an invariant conflicts with the request; a kiosk CSV header or `app.db` schema contract change; a new runtime dependency of the Windows kiosk exe (stdlib first). Not blocked: web/ packages and dev/test tools (widely used, pinned, lockfile committed, named in the PR); web migrations (apply on a Neon test branch first).
7. Work maps to one item code (registry `docs/ke_hoach/SO_DANG_KY_33_MUC.md`); test first. Subagents: read-only search, and the checker for size M and L items only (Truong, 2026-12-12; size S = self-check, no checker); they never push.

## Multi-session workflow (Truong's decisions; not measurable by a one-session eval, kept by fiat — TL1)
- Progress line in `docs/ke_hoach/TIEN_DO.md` after each item. Branch handoff `docs/phien/<branch, "/"→"__">.md` from `_TEMPLATE.md` (≤150 lines). Near ~400k tokens the Stop hook asks you to write state there; then keep working (it is the recovery point). Never ask Truong to open a new session or paste a prompt.
- Roles: Opus plans (branch + handoff + `docs/phien/<ITEM>_GIAO_THUC.md`, never codes the feature) and then starts the lead/coder session itself (`create_session`; without that tool it continues as lead). Sonnet codes and checks; for M/L items it starts its own checker (subagent or `create_session`). Haiku only reads; Fable researches into `docs/fable/`. Team size and budget: `docs/phien/_GIAO_THUC_GON.md`.
- Keep control modes (`stb_tuan`, `stb_co_bu`, A1/A3) — `du_lieu_test/` scripts reproduce numbers with them.

## Academic integrity
- Verification numbers are SIMULATED; never present them as a real survey.
- Report commentary and conclusions are written by the student; never draft them. Correct name: **Gale–Shapley**.
