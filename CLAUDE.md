# CLAUDE.md — RB-DA club allocation kiosk

**Reply to Truong in Vietnamese.** Keep identifiers exactly as in the code.

## Project
Offline Windows kiosk (Python 3.11, SQLite `app.db`, HTML/JS UI in pywebview) allocating ~800 students to ~20 clubs; a student's science-research project. Algorithm RB-DA: student-proposing Deferred Acceptance (Gale–Shapley) + two-pass soft reserves (Kominers & Sönmez 2016) + single tie-breaking (STB) + two-tier priority (tested: −score then STB; untested: STB). Core: `rbda_priority_pipeline.py`; UI↔backend: `api*.py`.

## Checks (CI enforces all of these; run them before saying "done")
- Related tests only: `./.venv/bin/python -m pytest -q <files>` (full suite ~22 min; CI runs it).
- `python .claude/skills/soat-ma/scripts/kiem_nhanh.py --co-so origin/main --so-seed 20` — byte-identical default results, append-only logs, i18n, ruff.
- `tests/test_bat_bien_may.py` guards priority inputs, `hash()`, `run_history` triggers, CSV headers. Never weaken a guard test to make it pass: if the task needs it changed, stop and ask.
- Product code changed ⇒ `CHANGELOG.md` entry (item code, files, tests); CI fails otherwise.

## Judgment rules (no check can catch these)
1. Every new parameter defaults to the old behaviour.
2. Priority must never depend on preference rank or a previous run's outcome (anti-endogeneity, strategy-proofness) — not in `compute_club_priority`, not upstream via scores or flags. Only exception: default medals may come from rank order at the registration layer when every student can override them (FA-DAA D2).
3. Pipeline: backup → validate → lock STB → solve → verify → write in ONE transaction → export.
4. Errors: `{ok, data, errors}`, messages only in `i18n_errors.py`, then `python tao_i18n_js.py`.
5. A new choice function must pass substitutability and the law of aggregate demand, or be labelled "không bảo đảm ổn định".
6. Stop and ask when an invariant conflicts with the request, or a new library / schema or CSV change is needed.
7. Work maps to one item code (registry `docs/ke_hoach/SO_DANG_KY_33_MUC.md`); test first; no subagents unless Truong says so.

## Multi-session workflow (Truong's decisions; not measurable by a one-session eval, kept by fiat — TL1)
- Progress line in `docs/ke_hoach/TIEN_DO.md` after each item. Branch handoff `docs/phien/<branch, "/"→"__">.md` from `_TEMPLATE.md` (≤150 lines); near ~400k tokens of context, write state there and stop.
- Roles: Opus plans (branch + handoff + `docs/phien/<ITEM>_GIAO_THUC.md`, ends with branch name and lead prompt, never codes the feature); Sonnet codes and checks; Haiku only reads; Fable researches into `docs/fable/`. Team size and budget: `docs/phien/_GIAO_THUC_GON.md`.
- Keep control modes (`stb_tuan`, `stb_co_bu`, A1/A3) — `du_lieu_test/` scripts reproduce numbers with them.

## Academic integrity
- Verification numbers are SIMULATED; never present them as a real survey.
- Report commentary and conclusions are written by the student; never draft them. Correct name: **Gale–Shapley**.
