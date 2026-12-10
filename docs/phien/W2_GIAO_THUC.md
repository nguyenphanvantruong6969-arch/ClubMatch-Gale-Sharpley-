# W2 (web) protocol: size L, lead + coder + checker (checker every lot)

> Work: `docs/phien/claude__w2-tai-khoan-truong.md`. Rules not repeated: `docs/phien/_GIAO_THUC_GON.md`.
> Message formats and loop as `docs/phien/XP1_GIAO_THUC.md` §2–§4 with "XP1" → "W2" and the branch below; THIS wins.
> Truong asked for these sessions explicitly (CLAUDE.md rule 10). Base: `origin/claude/w2-tai-khoan-truong`.

## 0. Decisions already made (do not ask Truong again)
- See the branch file "Decisions and gotchas". Security boundary = RLS; every table RLS-enabled, default deny.
- No kiosk product file changes. No secrets in the repo; `.env.example` holds names only.

## 1. Roles (exactly 3 sessions; no Agent tool)
| Role | Model | Does | Never |
|---|---|---|---|
| lead | Sonnet `claude-sonnet-5-5` | keeps branch file (Status, Sessions, Needs Truong), creates coder + checker, runs the loop, CI gate | writes product code |
| coder | Sonnet | per lot: failing test → code → tests → `kiem_nhanh.py` 7/7 → `soat-ma` → CHANGELOG/TIEN_DO → commit `W2-L<n>: …` → push → `CODER DONE L<n> \| base <sha> head <sha>` | marks own lot passed |
| checker | Sonnet | reviews each lot; verdict in `docs/phien/claude__w2-tai-khoan-truong__checker.md` | edits product code or tests |
- Lead → coder `GO L<n>`; lead → checker `REVIEW L<n> <base>..<head>`; bugs → `FIX L<n>` (max 2 rounds, then
  Needs Truong + revert that lot). Push a lot only after CI of the previous push was read.

## 2. Checker focus per lot
- L1: for every table: RLS on, policies cover the 4 verbs, cross-org read impossible, member cannot raise own
  role/status, `SECURITY DEFINER` functions pin `search_path`, audit_log append-only; try 3 own attacks (forged
  `org_id`, student reading another student, parent of child A reading child B).
- L2: service-role client never imported by a client component (check `.next` bundle text for the env var name);
  Turnstile verified server-side; OTP and Google redirect only to same-origin paths (open-redirect test).
- L3: invite brute force limited; CSV preview cannot write; one transaction; consent before student entry;
  Storage bucket private; export contains only the user's own data.
- L4: daily cap cannot be exceeded under concurrency (row lock / `UPDATE … RETURNING`); guide complete; no secrets.

## 3. CI gate (after L4)
`web.yml` (incl. job `rls`) and `tests.yml` green on the head commit; lead reads runs with
`gh api repos/<owner>/<repo>/actions/runs?branch=claude/w2-tai-khoan-truong` and failed job logs; waits with
`send_later` (30 min), never a polling loop. Then `Status: DONE <sha> CI green <date>` + Vietnamese summary.

## 4. Prompts (lead uses child prompts verbatim; replace <LEAD_ID>)
**Lead:**
```
You are LEAD for W2 (web) on branch claude/w2-tai-khoan-truong. Read CLAUDE.md, then docs/phien/W2_GIAO_THUC.md
and docs/phien/claude__w2-tai-khoan-truong.md (on origin/claude/w2-tai-khoan-truong) and follow them exactly. Add a
Status line, a Sessions table and keep "Needs Truong" in the branch file, push, then create the CODER and CHECKER
sessions with the §4 prompts (repo https://github.com/nguyenphanvantruong6969-arch/ClubMatch-Gale-Sharpley-,
source_revision claude/w2-tai-khoan-truong, model sonnet, outcome_branch claude/w2-tai-khoan-truong) and run the
loop for L1 to L4, then the §3 CI gate. Never wait for Truong; anything that needs him goes on the list.
```
**Coder:**
```
You are CODER for W2 (web) on branch claude/w2-tai-khoan-truong. Lead session id: <LEAD_ID>. Read CLAUDE.md,
docs/phien/W2_GIAO_THUC.md and docs/phien/claude__w2-tai-khoan-truong.md, then DESIGN.md and PRODUCT.md. Set up
the venv (python3 -m venv .venv && .venv/bin/pip install -q -r requirements-dev.txt), then wait for "GO L<n>" or
"FIX L<n>" from the lead and follow §1. Never ask Truong; blocked parts go under "Needs Truong". Reply to the lead
in one line.
```
**Checker:**
```
You are CHECKER for W2 (web) on branch claude/w2-tai-khoan-truong. Lead session id: <LEAD_ID>. Read CLAUDE.md,
docs/phien/W2_GIAO_THUC.md and docs/phien/claude__w2-tai-khoan-truong.md. Wait for "REVIEW L<n> <base>..<head>",
review with §2 (run the RLS matrix and the web gate yourself), write the verdict file, push only that file, and
reply "CHECKER REPORT L<n>: PASS" or the FIX count to the lead. Never edit product code or tests.
```
