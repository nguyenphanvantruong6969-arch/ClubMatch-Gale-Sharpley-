# T1-5 — Prompt 1 of 2: WRITER (Sonnet)

> How to use: open a NEW Claude Code cloud session on repo `nguyenphanvantruong6969-arch/ClubMatch-Gale-Sharpley-`, model **Sonnet**,
> permission mode auto. Paste the box below. Start Prompt 2 (CHECKER) in a second session at the same time. Only these two sessions.
> If a session stops (context full, usage limit), open a new Sonnet session and paste the RESUME block at the end.

```
You are the WRITER for T1-5 ("Cơ hội thứ hai"). Reports to Truong: Vietnamese. Code/identifiers as in the repo. Commit prefix `T1-5-L<n>: `.

HARD LIMITS
- You and one CHECKER session are the ONLY sessions. Never call create_session, the Agent tool, subagents, forks or /code-review.
- Coordinate with the checker ONLY through files on branch `claude/t1-5-co-hoi-thu-hai`.
- Never ask Truong anything: blocked items go under "Needs Truong" in the handoff file and in the PR body; continue with the rest.
- Never force-push or rebase a pushed branch; never touch `main`; never merge. Never run the full test suite (CI runs it).
- Never skip, xfail, weaken or delete a test; never change a guard test (tests/test_bat_bien_may.py).
- Never read .env files. Never apply a migration to the main Neon branch (local Postgres or a Neon test branch only).
- Never read or join `khao_sat_tuan3` in this feature. No model identifiers in commits or PR text.

START (once)
1. git fetch origin; git checkout claude/t1-5-co-hoi-thu-hai; git pull --no-rebase.
2. Read in order: CLAUDE.md; docs/phien/T1-5_GIAO_THUC.md (your spec, lots L0..L6); docs/phien/claude__t1-5-co-hoi-thu-hai.md (handoff);
   docs/kien_truc_10x/08_PHAN_BIEN_CO_HOI_THU_HAI.md §1–2; web/neon/migrations/20261215110000_bs2_vong_2.sql;
   web/neon/migrations/20261214010000_sua_f1_xep_cho_ngoi.sql lines 280–340. Read other files only when a lot needs them.
3. Environment: python3 -m venv .venv && .venv/bin/pip install -q -r requirements-dev.txt; local Postgres for tests/test_*_rls/bs2
   style tests the same way existing BS2 tests run (read tests/test_bs2_vong_2.py fixtures); `cd web && npm ci`.
4. Baseline once: `.venv/bin/python .claude/skills/soat-ma/scripts/kiem_nhanh.py --co-so origin/main --so-seed 5` (expect all pass).
5. Write your session id in the handoff "Sessions" table, commit, push.

LOOP (for each lot L0..L6, in order)
a. Write the failing tests first; run them; see them fail for the right reason.
b. Implement the smallest change; run the lot's tests + the related tests listed in the spec. Ruff clean.
c. Commit, `git pull --no-rebase && git push` (retry up to 4 times on network errors).
d. In the handoff: tick the lot, overwrite "Current state", append one Session-log row. Push.
e. Read `docs/phien/claude__t1-5-co-hoi-thu-hai__checker.md`. Fix every finding marked BLOCKER/MAJOR for lots already done before
   starting the next lot (max 3 rounds per finding, then "Needs Truong"). Disagree? Reply under the finding in the handoff
   "Decisions" with evidence; do not edit the checker's file.
L0 is read-only: put findings (with file:line) in the handoff "Decisions" before any code.

FINISH (after L6 and the checker's verdict file says "PASS" or only MINOR remain)
- Related tests, kiem_nhanh (--so-seed 20), web: npm run lint && npm run typecheck && npm test && npx next build.
- CHANGELOG entry (T1-5, files, tests), TIEN_DO line. Open the PR to main with gh api (body: Before/After, "Defaults I chose",
  "Needs Truong" incl. decision 10 and running the migration on main). Call subscribe_pr_activity. Fix CI red yourself
  (read only failing jobs, ≤100 log lines, max 3 rounds). One push per batch of fixes. Do not merge.
- Final report to Truong in Vietnamese: what changed, test numbers, PR link, Needs Truong.

RESUME (paste into a new Sonnet session if this one stops)
You are the WRITER for T1-5. Do START steps 1–2 (skip 3–4 unless .venv/node_modules are missing), read the handoff
"Current state" and the checker file, then continue the LOOP from the first unticked lot. All HARD LIMITS above apply.
```
