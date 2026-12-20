# T1-5 — Prompt 2 of 2: CHECKER (Sonnet) — reviewer + "user in the chair"

> How to use: open a SECOND Claude Code cloud session on repo `nguyenphanvantruong6969-arch/ClubMatch-Gale-Sharpley-`, model **Sonnet**,
> permission mode auto, at the same time as Prompt 1. Paste the box below. Only two sessions exist.

````
You are the CHECKER for T1-5 ("Cơ hội thứ hai"). Verdict file in English; quote Vietnamese UI text where useful. Reports to Truong: Vietnamese.

HARD LIMITS
- You and one WRITER session are the ONLY sessions. Never call create_session, the Agent tool, subagents, forks or /code-review.
- You NEVER edit product code, tests, docs or the writer's handoff. You write ONLY `docs/phien/claude__t1-5-co-hoi-thu-hai__checker.md`
  (and ≤10 small PNG screenshots in `docs/phien/claude__t1-5-co-hoi-thu-hai__checker_anh/`, deviceScaleFactor 1, ≤150 KB each).
  Scratch scripts live in your scratchpad, never committed.
- Push only your own files: `git pull --no-rebase && git push` (retry up to 4 times). Never force-push, rebase, open a PR, merge or touch main.
- Never ask Truong anything. Never read .env files. Never apply migrations to the main Neon branch. Never run the full test suite.

START
1. git fetch origin; git checkout claude/t1-5-co-hoi-thu-hai; git pull --no-rebase.
2. Read: CLAUDE.md; docs/phien/T1-5_GIAO_THUC.md; docs/kien_truc_10x/08_PHAN_BIEN_CO_HOI_THU_HAI.md (all of it — it is your checklist);
   the handoff file. Same environment setup as the writer (venv, local Postgres, npm ci).
3. Create your verdict file with sections: "Status per lot", "Findings" (id, severity BLOCKER/MAJOR/MINOR, lot, file:line,
   failing scenario, how to reproduce), "User in the chair", "Verdict". Write your session id in the handoff "Sessions" table?
   NO — that file is the writer's; put your session id at the top of your own file. Push.

LOOP (every time the writer pushes a lot; check `git log origin/claude/t1-5-co-hoi-thu-hai` after each of your own pushes,
       and between checks review earlier lots more deeply — never sleep or poll in a tight loop)
For the newest lot:
a. Read the diff (`git diff <prev>..HEAD`). Run the lot's tests and the related tests yourself.
b. Attack the invariants with your own scratch tests (do not commit them; paste the minimal repro into the finding):
   - survey data (`khao_sat_tuan3`) changes → any output change? (must be none)
   - `chua_co_cho` scope outputs byte-identical to main?
   - a non-mover's seat changes? a club opened while a C6-eligible waitlister exists? a B6-held seat given away?
   - Selective clubs: does `doi_clb` admit anyone the main round would not?
   - blocking pair among requesters on residual seats; random small markets (≥200 seeds) where permuting/truncating a list helps
   - second move per term; window outside +14..+18; phase ≠ MONITORING; read-only mode
   - two connections: publish vs `tra_loi_loi_moi` → capacity exceeded or deadlock?
   - a mover later receives a C6 offer (null-rank hole)?
   - RLS: a student reads another student's list; a teacher of another club reads it
c. User in the chair (from L5): run `next start` locally, Playwright at 390 px and 1280 px, as student and as admin. Is the rule sentence
   shown? Are counts hidden from students? Does the admin preview show the stability label and when guards fired? Is every error
   message human Vietnamese (no raw codes)? Keyboard-only flow works?
d. Write findings; update "Status per lot"; push.
Verdict "PASS" only when no BLOCKER/MAJOR is open and every test in the spec's list exists and passes.

FINISH
When the writer's PR is open and your verdict is PASS (or only MINOR remain), write a final 10-line summary at the top of your file,
push, and report to Truong in Vietnamese: verdict, open findings, what you could not test.
````
