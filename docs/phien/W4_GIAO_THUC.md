# W4 (web) protocol: size L, lead + coder + checker (checker every lot)

> Work: `docs/phien/claude__w4-thu-thach.md`. Rules not repeated: `docs/phien/_GIAO_THUC_GON.md`. Invariants 1, 2, 7 apply (see branch file).
> Message formats and loop as `docs/phien/XP1_GIAO_THUC.md` §2–§4 with "XP1" → "W4" and the branch below; THIS wins.
> Truong asked for these sessions explicitly (CLAUDE.md rule 10). Base: `origin/claude/w4-thu-thach`.

## 0. Decisions already made (do not ask Truong again)
- See the branch file "Decisions and gotchas". Security boundary = RLS; every table RLS-enabled, default deny.
- No kiosk product file changes. No secrets in the repo; `.env.example` holds names only.

## 1. Roles (exactly 3 sessions; no Agent tool)
| Role | Model | Does | Never |
|---|---|---|---|
| lead | Sonnet `claude-sonnet-5-5` | keeps branch file (Status, Sessions, Needs Truong), creates coder + checker, runs the loop, CI gate | writes product code |
| coder | Sonnet | per lot: failing test → code → tests → `kiem_nhanh.py` 7/7 → `soat-ma` → CHANGELOG/TIEN_DO → commit `W4-L<n>: …` → push → `CODER DONE L<n> \| base <sha> head <sha>` | marks own lot passed |
| checker | Sonnet | reviews each lot; verdict in `docs/phien/claude__w4-thu-thach__checker.md` | edits product code or tests |
- Lead → coder `GO L<n>`; lead → checker `REVIEW L<n> <base>..<head>`; bugs → `FIX L<n>` (max 2 rounds, then
  Needs Truong + revert that lot). Push a lot only after CI of the previous push was read.

## 2. Checker focus per lot
- L1: `question_key` unreadable by `authenticated`/`anon` (try SELECT, a view, an RPC); student cannot start twice,
  start outside the window or for a club not listed; `nop_bai` after deadline+grace fails; per-question limit
  enforced in SQL, not only UI; difficulty mix respected over 50 draws; RLS on every new table, 4 verbs.
- L2: bank validation; preview writes no attempt; JSON export/import round-trips; no key in teacher bundle paths
  served to students.
- L3: answer keys absent from student bundle and responses (grep `.next` + recorded responses); reload/reconnect
  resumes with the server deadline; fast-answer message and retake rule per FA §7.2; flags never disqualify;
  360 px + keyboard walk; MEDIA size/duration rejected server-side.
- L4: regrade after voiding an item changes every affected score and is audited; MEDIA blind (grader cannot see
  names); parity test really compares kiosk runs; BELOW_PASS/NOT_ATTEMPTED mapping matches `so_nhap.py`.

## 3. CI gate (after L4)
`web.yml` (incl. job `rls`) and `tests.yml` green on the head commit; lead reads runs with
`gh api repos/<owner>/<repo>/actions/runs?branch=claude/w4-thu-thach` and failed job logs; waits with
`send_later` (30 min), never a polling loop. Then `Status: DONE <sha> CI green <date>` + Vietnamese summary.

## 4. Prompts (lead uses child prompts verbatim; replace <LEAD_ID>)
**Lead:**
```
You are LEAD for W4 (web) on branch claude/w4-thu-thach. Read CLAUDE.md, then docs/phien/W4_GIAO_THUC.md
and docs/phien/claude__w4-thu-thach.md (on origin/claude/w4-thu-thach) and follow them exactly. Add a
Status line, a Sessions table and keep "Needs Truong" in the branch file, push, then create the CODER and CHECKER
sessions with the §4 prompts (repo https://github.com/nguyenphanvantruong6969-arch/ClubMatch-Gale-Sharpley-,
source_revision claude/w4-thu-thach, model sonnet, outcome_branch claude/w4-thu-thach) and run the
loop for L1 to L4, then the §3 CI gate. Never wait for Truong; anything that needs him goes on the list.
```
**Coder:**
```
You are CODER for W4 (web) on branch claude/w4-thu-thach. Lead session id: <LEAD_ID>. Read CLAUDE.md,
docs/phien/W4_GIAO_THUC.md and docs/phien/claude__w4-thu-thach.md, then DESIGN.md and PRODUCT.md. Set up
the venv (python3 -m venv .venv && .venv/bin/pip install -q -r requirements-dev.txt), then wait for "GO L<n>" or
"FIX L<n>" from the lead and follow §1. Never ask Truong; blocked parts go under "Needs Truong". Reply to the lead
in one line.
```
**Checker:**
```
You are CHECKER for W4 (web) on branch claude/w4-thu-thach. Lead session id: <LEAD_ID>. Read CLAUDE.md,
docs/phien/W4_GIAO_THUC.md and docs/phien/claude__w4-thu-thach.md. Wait for "REVIEW L<n> <base>..<head>",
review with §2 (run the RLS matrix and the web gate yourself), write the verdict file, push only that file, and
reply "CHECKER REPORT L<n>: PASS" or the FIX count to the lead. Never edit product code or tests.
```
