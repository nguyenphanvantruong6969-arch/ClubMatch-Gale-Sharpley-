# W0 (web) protocol — size M: coder + checker, no lead

> Source of work: `docs/phien/claude__w0-web-khung.md` (goal, Plan L1–L4, acceptance, gotchas).
> Rules not repeated here: `docs/phien/_GIAO_THUC_GON.md` (budget, lots, FIX rounds). THIS file wins on conflict.
> Truong asks for these sessions explicitly (CLAUDE.md rule 10 satisfied). Base: `origin/claude/w0-web-khung`.

## 0. Decisions already made (do not ask Truong again)
- Engine runs the kiosk's own Python code in a Vercel Python Function; no TypeScript port in W0.
- New libraries allowed, inside `web/` only: Next.js, React, TypeScript, Tailwind, next-intl, Vitest, ESLint.
  No new Python runtime dependency. Anything else → "Needs Truong".
- No kiosk product file changes except `.gitignore`, `pyproject.toml` (exclude generated copy), registry,
  CHANGELOG, TIEN_DO. A kiosk change looks necessary → "Needs Truong", do not make it.
- Accounts (Vercel, Supabase) are Truong's job; never ask for passwords or tokens in chat.

## 1. Roles
| Role | Model | Does | Never |
|---|---|---|---|
| coder | Sonnet `claude-sonnet-5-5` | L1→L4: test first, code, related tests, `soat-ma`, CHANGELOG/TIEN_DO, commit+push, CI gate | marks own milestone passed |
| checker | Sonnet `claude-sonnet-5-5` | reviews at MILESTONE 1 (after L2) and 2 (after L4); verdict file only | edits product code or tests |

## 2. Coder loop per lot
1. `git fetch origin main && git merge --no-edit FETCH_HEAD` (never rebase/force-push).
2. Failing test from the lot's boxes → minimal code → the lot's tests + ≤ 3 related (quiet).
   Web: `cd web && npm ci && npm run lint && npm run typecheck && npm test && npx next build`.
3. Invariant 1: `.claude/skills/soat-ma/scripts/kiem_nhanh.py | tail -10` must be 7/7 (incl. `trung_khit`).
4. `soat-ma` four tiers (report only) → CHANGELOG + TIEN_DO row `W0-L<n>` → commit `W0-L<n>: …` → push.
5. Tick the boxes in the branch file, update "Current state" (3 lines), push.
- After L2 and after L4 write `MILESTONE <k> READY | base <sha> head <sha>` in the branch file; Truong then
  pastes the checker prompt. Continue with the next lot while waiting; apply `FIX` items when they arrive.
- Max 2 FIX rounds per milestone, then "Needs Truong" + note, move on.
- Before pushing again, read CI of the previous push (`gh api` on `actions/runs?branch=claude/w0-web-khung`).

## 3. Checker (per milestone)
Reads `git diff <base>..<head>`, runs the lot's tests, then:
- M1: byte-identity is real (test compares rows AND STB numbers, 3 datasets × 5 seeds, not a hash of itself);
  module list comes from import tracing; handler returns `{ok, data, errors}` with codes from
  `i18n_errors.py`; dataset whitelist (no path traversal: `../`, absolute path, unknown name); `/tmp` only;
  `run_history` append-only (invariant 4); coverage of `run.py` via `chay()`.
- M2: memo numbers match `do_spike.py` output (re-run one); every limit has URL + date; registry JSON valid
  and existing items untouched; `web.yml` only triggers on `web/**`; no secret in any file; CI green.
- Verdict in `docs/phien/claude__w0-web-khung__checker.md` (≤ 30 lines: PASS or numbered FIX list); push only
  that file.

## 4. Prompts
**Coder** (Truong pastes into a new Sonnet session; this is the "lead prompt" for size M):
```
You are CODER for W0 (web) on branch claude/w0-web-khung. Read CLAUDE.md, then docs/phien/W0_GIAO_THUC.md
and docs/phien/claude__w0-web-khung.md (on origin/claude/w0-web-khung) and follow them exactly. Set up the
venv (python3 -m venv .venv && .venv/bin/pip install -q -r requirements-dev.txt), then do L1 to L4 with the
§2 loop, writing MILESTONE lines after L2 and L4. Never ask Truong; anything that needs him goes under
"Needs Truong" in the branch file. Finish with the CI gate green and a Vietnamese summary (≤ 10 lines) in
the branch file.
```
**Checker** (Truong pastes when a MILESTONE line appears):
```
You are CHECKER for W0 (web) on branch claude/w0-web-khung. Read CLAUDE.md, docs/phien/W0_GIAO_THUC.md and
docs/phien/claude__w0-web-khung.md. Find the newest "MILESTONE <k> READY | base .. head .." line, review
that range with protocol §3, set up the venv if you need to run tests, and write the verdict file. Never
edit product code or tests. Push only docs/phien/claude__w0-web-khung__checker.md.
```
