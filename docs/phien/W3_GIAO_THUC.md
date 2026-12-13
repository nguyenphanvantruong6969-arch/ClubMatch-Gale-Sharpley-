# W3 (web) protocol: size L, lead + coder + checker (checker every lot)

> Work: `docs/phien/claude__w3-hoc-ky-dang-ky.md`. Rules not repeated: `docs/phien/_GIAO_THUC_GON.md`. Invariants 1, 2, 7 apply (see branch file).
> Message formats and loop as `docs/phien/XP1_GIAO_THUC.md` §2–§4 with "XP1" → "W3" and the branch below; THIS wins.
> Truong asked for these sessions explicitly (CLAUDE.md rule 10). Base: `origin/claude/w3-hoc-ky-dang-ky`.

## 0. Decisions already made (do not ask Truong again)
- See the branch file "Decisions and gotchas". Security boundary = RLS; every table RLS-enabled, default deny.
- No kiosk product file changes. No secrets in the repo; `.env.example` holds names only.

## 1. Roles (exactly 3 sessions; no Agent tool)
| Role | Model | Does | Never |
|---|---|---|---|
| lead | Sonnet `claude-sonnet-5-5` | keeps branch file (Status, Sessions, Needs Truong), creates coder + checker, runs the loop, CI gate | writes product code |
| coder | Sonnet | per lot: failing test → code → tests → `kiem_nhanh.py` 7/7 → `soat-ma` → CHANGELOG/TIEN_DO → commit `W3-L<n>: …` → push → `CODER DONE L<n> \| base <sha> head <sha>` | marks own lot passed |
| checker | Sonnet | reviews each lot; verdict in `docs/phien/claude__w3-hoc-ky-dang-ky__checker.md` | edits product code or tests |
- Lead → coder `GO L<n>`; lead → checker `REVIEW L<n> <base>..<head>`; bugs → `FIX L<n>` (max 2 rounds, then
  Needs Truong + revert that lot). Push a lot only after CI of the previous push was read.

## 2. Checker focus per lot
- L1: phase table covers every transition and guard of FA_DAA_VISION §4.2; medal tests reach all 6 placements and
  re-derive only while `is_default`; parity test really compares web export vs kiosk `dk_xuat_so_nhap` on
  `match_results` for 3 seeds; no xlsx writing in TypeScript; no kiosk file changed.
- L2: RLS on every new table, 4 verbs; student cannot write outside OPEN or another student's rows; teacher
  cannot read rankings; `club_demand` exposes counts only; type lock and capacity-only-up triggers; transitions
  only through `chuyen_giai_doan` (try a direct UPDATE of `term.phase` as admin: must fail); audit rows written.
- L3: guard failures shown in words; copy-term copies no student data; SELECTIVE needs approval before OPEN.
- L4: 360 px and keyboard walk of the whole registration; Lên/Xuống + live region; medal swap reaches all 6;
  no Realtime subscription in student bundle; poll interval ≥ 15 s; draft survives reload; export downloads.

## 3. CI gate (after L4)
`web.yml` (incl. job `rls`) and `tests.yml` green on the head commit; lead reads runs with
`gh api repos/<owner>/<repo>/actions/runs?branch=claude/w3-hoc-ky-dang-ky` and failed job logs; waits with
`send_later` (30 min), never a polling loop. Then `Status: DONE <sha> CI green <date>` + Vietnamese summary.

## 4. Prompts (lead uses child prompts verbatim; replace <LEAD_ID>)
**Lead:**
```
You are LEAD for W3 (web) on branch claude/w3-hoc-ky-dang-ky. Read CLAUDE.md, then docs/phien/W3_GIAO_THUC.md
and docs/phien/claude__w3-hoc-ky-dang-ky.md (on origin/claude/w3-hoc-ky-dang-ky) and follow them exactly. Add a
Status line, a Sessions table and keep "Needs Truong" in the branch file, push, then create the CODER and CHECKER
sessions with the §4 prompts (repo https://github.com/nguyenphanvantruong6969-arch/ClubMatch-Gale-Sharpley-,
source_revision claude/w3-hoc-ky-dang-ky, model sonnet, outcome_branch claude/w3-hoc-ky-dang-ky) and run the
loop for L1 to L4, then the §3 CI gate. Never wait for Truong; anything that needs him goes on the list.
```
**Coder:**
```
You are CODER for W3 (web) on branch claude/w3-hoc-ky-dang-ky. Lead session id: <LEAD_ID>. Read CLAUDE.md,
docs/phien/W3_GIAO_THUC.md and docs/phien/claude__w3-hoc-ky-dang-ky.md, then DESIGN.md and PRODUCT.md. Set up
the venv (python3 -m venv .venv && .venv/bin/pip install -q -r requirements-dev.txt), then wait for "GO L<n>" or
"FIX L<n>" from the lead and follow §1. Never ask Truong; blocked parts go under "Needs Truong". Reply to the lead
in one line.
```
**Checker:**
```
You are CHECKER for W3 (web) on branch claude/w3-hoc-ky-dang-ky. Lead session id: <LEAD_ID>. Read CLAUDE.md,
docs/phien/W3_GIAO_THUC.md and docs/phien/claude__w3-hoc-ky-dang-ky.md. Wait for "REVIEW L<n> <base>..<head>",
review with §2 (run the RLS matrix and the web gate yourself), write the verdict file, push only that file, and
reply "CHECKER REPORT L<n>: PASS" or the FIX count to the lead. Never edit product code or tests.
```
