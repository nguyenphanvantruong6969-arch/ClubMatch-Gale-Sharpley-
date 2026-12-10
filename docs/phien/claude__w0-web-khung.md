# Branch handoff: claude/w0-web-khung

Status: PLANNED 2026-12-10 (Opus). Not started.

## Feature / goal
W0 of the web ecosystem (`docs/ke_hoach/web/KIEN_TRUC_WEB.md` §10): a `web/` Next.js skeleton with CI and a
Vercel deployment, plus a **spike** that runs the existing Python engine (`api.py::run_pipeline`) inside a Vercel
Python Function and proves its results are byte-identical to the kiosk. Output: a decision memo, "engine option A
(Python on Vercel) or D (GitHub Actions)", backed by measured numbers. No product behaviour of the kiosk changes.
Item code W0 is NEW (outside Z1…G5): Truong sent the W0–W5 table on 2026-12-10, taken as approval (see Decisions).

## Plan (written by Opus; ticked by Sonnet)
Size M (protocol `docs/phien/W0_GIAO_THUC.md`). L1–L4 must-ship; L3's deployed part may wait on Truong.

### L1 — `web/` skeleton + web CI
- [ ] `web/`: Next.js (App Router) + TypeScript strict + Tailwind + `next-intl` (vi default, en). One page `/`
      showing product name placeholder + "đang xây dựng"; VI/EN switch. `npm` with committed `package-lock.json`.
- [ ] Design system wired in: copy `docs/ke_hoach/web/tokens.css` to `web/app/tokens.css`, map tier-2 tokens
      into Tailwind `@theme`; Be Vietnam Pro via `next/font` (400/500/600/700, latin + vietnamese subsets);
      `<meta name="text-scale" content="scale">`. Rules: `DESIGN.md` + `PRODUCT.md` (repo root); visual
      reference `docs/ke_hoach/web/BO_THIET_KE.html`. The placeholder page follows DESIGN.md (light, warm paper).
- [ ] Scripts `lint`, `typecheck`, `test` (Vitest, one test of the i18n message files having the same keys).
- [ ] `.github/workflows/web.yml`: on push/PR touching `web/**` or itself; Node LTS; `npm ci`, lint, typecheck,
      test, `next build`. Do NOT edit `tests.yml`.
- [ ] Root hygiene: `.gitignore` for `web/node_modules`, `web/.next`, `web/api/_dong_co/`; `pyproject.toml`
      coverage `omit` + ruff `extend-exclude` for `web/node_modules`, `web/api/_dong_co` (generated copy).

### L2 — engine spike, local (MILESTONE 1)
- [ ] `web/scripts/dong_goi_dong_co.py`: copies the engine's runtime modules from the repo root into
      `web/api/_dong_co/`. Module list is FOUND by import tracing from `api.py` (modulefinder or AST walk of
      local imports), not hand-typed; excludes `main.py`, `browser_host.py`, pywebview. Idempotent.
- [ ] `web/api/engine/run.py`: Vercel Python handler (`BaseHTTPRequestHandler` class named `handler`). Body
      `{dataset, seed}`; `dataset` ∈ a fixed whitelist of bundled sample Sổ nhập files (no uploads in W0).
      Builds a workspace under `/tmp` the SAME way the kiosk test harness does (`kiem_nhanh.py::_CHAY_BO`),
      calls `run_pipeline(seed)`, returns `{ok, data:{rows, sha256 of match_results rows + STB numbers,
      seconds_import, seconds_solve}, errors:[{code, params}]}` (invariant 6). Logic in a plain function
      `chay(dataset, seed)` so tests call it without HTTP.
- [ ] `tests/test_w0_dong_co_web.py`: after packaging, `chay()` vs kiosk `_chay_bo` on 3 datasets × 5 seeds →
      identical rows and STB (invariant 1, 3); unknown dataset → `ok:false`; `run_history` gains one row per run.
- [ ] `web/scripts/do_spike.py`: local numbers — time for 120 / 800 HS (`SO_NHAP_DQT_800HS_HOP_LE.xlsx`),
      size of `_dong_co/` + needed site-packages (openpyxl; reportlab only if imported by the run path).

### L3 — Vercel deployment config + deployed measurement
- [ ] `web/vercel.json`: region `sin1`; Python function config for `api/engine/run.py` (runtime, maxDuration,
      includeFiles for `_dong_co/**` and the sample data); build command runs the packaging script then
      `next build`. `web/requirements.txt` with the engine's pinned runtime deps only (from root
      `requirements.txt`, without pywebview/pythonnet).
- [ ] `docs/ke_hoach/web/W0_HUONG_DAN_TAI_KHOAN.md` (Vietnamese, plain words, numbered clicks): Vercel account
      via GitHub, import repo, Root Directory `web`, deploy; create Supabase projects `clubmatch-test` and
      `clubmatch-prod` (Singapore) — NOT used in W0, prepared for W2.
- [ ] If a deploy URL exists (Truong writes it under "Needs Truong"): 5 cold + 5 warm calls per dataset,
      compare `sha256` with local. Otherwise mark this box "waiting for Truong" and continue to L4.

### L4 — decision memo + bookkeeping (MILESTONE 2)
- [ ] `docs/ke_hoach/web/W0_KET_QUA_SPIKE.md` (Vietnamese, ≤ 80 lines): free-tier limits re-checked TODAY
      with source URL + date (Vercel Hobby function duration/size/Python version, Supabase Free, Brevo,
      Turnstile, Sentry); measurement table; recommendation A or D with the numbers; open risks.
- [ ] Registry: add W0–W5 (one line each, from KIEN_TRUC_WEB §10) to `SO_DANG_KY_33_MUC.md` and
      `ke_hoach_thay_doi.json` (valid JSON, same fields as existing items); W0 state = done.
- [ ] `CHANGELOG.md` (W0, files, tests), `TIEN_DO.md` row, this file's final summary.

## Acceptance
`web.yml` green; `tests.yml` green incl. coverage ≥ 85 % and `test_w0_dong_co_web.py`; `kiem_nhanh.py` 7/7;
memo states A or D with measured seconds and MB (local always; deployed if Truong deployed).

## Current state (overwrite each handoff)
- Done so far: plan + protocol written; architecture saved at `docs/ke_hoach/web/KIEN_TRUC_WEB.md`.
- In progress: nothing. Tests: none yet. Open problems: see Needs Truong.

## Decisions and gotchas (keep short)
- Engine = existing Python code, NOT a TypeScript port (KIEN_TRUC_WEB §6.1 option A). The TS demo is W1.
- New libraries approved with the W0–W5 table (Truong 2026-12-10): Next.js, React, TypeScript, Tailwind,
  next-intl, Vitest, ESLint — inside `web/` only. Anything else → Needs Truong (rule 7).
- The engine copy in `web/api/_dong_co/` is GENERATED and gitignored: one source of truth (repo root).
  Gotcha: Vercel builds from Root Directory `web`; files outside it may not be visible → packaging must work
  with Vercel's "include files outside root directory" setting ON; L3 verifies, fallback = CI step that
  packages before deploy. Gotcha: Vercel's build image may lack the right Python — check in L3.
- Coverage source is `.`: `web/api/engine/run.py` counts toward the 85 % floor → keep it thin, tested via
  `chay()`. Do not omit it from coverage; omit only the generated copy.
- Name clash: `tests/test_wharton.py` uses spec labels "W1–W9". Web items use W0–W5; always write "W0 (web)"
  in CHANGELOG/registry to avoid confusion.
- Algorithm mode on the web (RB-DA vs FA-DAA layer) is an open question (KIEN_TRUC_WEB §12 Q6); W0 runs the
  kiosk DEFAULT config only.

## Needs Truong
- [ ] Create Vercel account + import repo (guide from L3). Paste the deploy URL here.
- [ ] Confirm: W0–W5 item codes and the new web libraries above are approved (planner assumed yes).

## Next steps (ordered)
1. Truong starts the CODER with the prompt in `W0_GIAO_THUC.md` §4.

## Files touched
- docs/ke_hoach/web/KIEN_TRUC_WEB.md: architecture (Truong's upload)
- docs/phien/claude__w0-web-khung.md, docs/phien/W0_GIAO_THUC.md: plan + protocol

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-10 | Opus | Plan L1–L4, protocol, saved architecture | size M |
