# W1 (web) protocol: size M, coder + checker, no lead

> Work: `docs/phien/claude__w1-trang-gioi-thieu.md`. Rules not repeated: `docs/phien/_GIAO_THUC_GON.md`.
> Mechanics identical to `docs/phien/W0_GIAO_THUC.md` §1–§3 with "W0" → "W1" and the branch below; THIS file wins.
> Truong asks for these sessions explicitly (CLAUDE.md rule 10). Base: `origin/claude/w1-trang-gioi-thieu`.

## 0. Decisions already made (do not ask Truong again)
- Design source of truth: `DESIGN.md`, `PRODUCT.md` (repo root), `docs/ke_hoach/web/tokens.css`; visual reference
  `docs/ke_hoach/web/BO_THIET_KE.html`. Where a page needs something DESIGN.md does not cover, follow its spirit
  and add one line to DESIGN.md (component section), do not invent a second style.
- No new libraries (W0 set only). No kiosk product file changes (W1 only reads the engine to make fixtures).
- Academic integrity: research page "Kết quả"/"Nhận định" stay empty for Truong; numbers labelled "mô phỏng".

## 1. Coder loop: as W0 §2, plus
- Web gate per lot: `cd web && npm ci && npm run lint && npm run typecheck && npm test && npx next build`.
- Screens: after L2 and L4, 3 screenshots max (360 px home, 1280 px home, 360 px demo mid-run),
  `deviceScaleFactor: 1`, saved under `docs/ke_hoach/web/w1_anh/`, linked in the MILESTONE line.
- `kiem_nhanh.py` 7/7 once per lot (kiosk untouched, must stay so).
- MILESTONE lines after L2 and L4: `MILESTONE <k> READY | base <sha> head <sha>`.

## 2. Checker focus
- M1: tokens used (no raw colors/px font sizes in components), locale URLs (`/`, `/en/...`, `lang`), nav keyboard
  and popover, every page in both languages, DESIGN.md Don'ts, copy has no em dashes, privacy/terms carry DRAFT.
- M2: demo parity is real (fixtures come from the kiosk engine; vitest compares the full matching; pytest
  regenerates); demo usable by keyboard and screen reader (log list, live region), reduced motion; research page
  placeholders empty, citations correct (Gale–Shapley spelling); 360 px / 200 % zoom no horizontal scroll; CI green.
- Verdict: `docs/phien/claude__w1-trang-gioi-thieu__checker.md` (≤ 30 lines, PASS or numbered FIX list).

## 4. Prompts
**Coder** (Truong pastes into a new Sonnet session):
```
You are CODER for W1 (web) on branch claude/w1-trang-gioi-thieu. Read CLAUDE.md, then docs/phien/W1_GIAO_THUC.md,
docs/phien/W0_GIAO_THUC.md §1-§3 and docs/phien/claude__w1-trang-gioi-thieu.md (on origin/claude/w1-trang-gioi-thieu),
then DESIGN.md and PRODUCT.md, and follow them exactly. Set up the venv (python3 -m venv .venv &&
.venv/bin/pip install -q -r requirements-dev.txt), then do L1 to L4 with the loop, writing MILESTONE lines after
L2 and L4. Never ask Truong; anything that needs him goes under "Needs Truong" in the branch file. Finish with CI
green and a Vietnamese summary (≤ 10 lines) in the branch file.
```
**Checker** (Truong pastes when a MILESTONE line appears):
```
You are CHECKER for W1 (web) on branch claude/w1-trang-gioi-thieu. Read CLAUDE.md, docs/phien/W1_GIAO_THUC.md,
docs/phien/claude__w1-trang-gioi-thieu.md, DESIGN.md and PRODUCT.md. Find the newest "MILESTONE <k> READY |
base .. head .." line, review that range with W1_GIAO_THUC §2 (run the web gate and the lot's tests; look at the
pages in Chromium at 360 and 1280 px), and write the verdict file. Never edit product code or tests. Push only
docs/phien/claude__w1-trang-gioi-thieu__checker.md.
```
