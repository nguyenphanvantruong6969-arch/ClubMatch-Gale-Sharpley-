# BS1–BS5 protocol (web gaps found 2026-12-15; Truong: "start building, 5 Sonnet sessions in parallel")

Source of the gaps: `docs/ke_hoach/web/KIEN_TRUC_WEB.md` §7.6–7.7 vs `web/` on main 927e91b.
Lean rules: `docs/phien/_GIAO_THUC_GON.md`. Autonomy and Done: `CLAUDE.md`. Language of code/UI: as the
neighbouring files (Vietnamese identifiers, VI/EN messages in `web/messages/*.json`).
Dropped on purpose: "ưu tiên bù kỳ sau" (priority from a previous outcome breaks judgment rule 2).
Not started (Needs Truong): fairness by gender (new personal-data column; Truong decides).

## 0. Rules shared by all five sessions (they run IN PARALLEL)
- One branch each, from `claude/exciting-wozniak-ld0fex` (holds this file): `claude/bs<N>-<slug>`.
- Migration timestamps are reserved so files never collide: BS1 `20261215100000`, BS2 `20261215110000`,
  BS3 `20261215120000` (only if needed), BS4 `20261215130000` (only if needed), BS5 none.
- Shared files other sessions also edit: `CHANGELOG.md` (add your entry at the top), `docs/ke_hoach/TIEN_DO.md`
  (append one line at the end), `.github/workflows/web.yml` (append your `tests/test_bs<N>_*.py` to the END of
  the `rls` pytest line), `web/messages/{vi,en}.json` (add a new top-level key block `bs<N>`; do not reorder).
  Before the final push: `git fetch origin main && git merge origin/main`, resolve these by keeping both sides.
- Numbers shown to users from simulated data carry the label «mô phỏng» (academic integrity).
- Checks before Done: web (`cd web && npm ci && npm run lint && npm run typecheck && npm test && npx next build`),
  your Python RLS test if you wrote one (needs Postgres: CI job `rls` runs it; run locally if `pg_ctl` exists),
  `python .claude/skills/soat-ma/scripts/kiem_nhanh.py --co-so origin/main --so-seed 20 | tail -10`.
- PR body: Before/After, "Defaults I chose", "Needs Truong". Then `subscribe_pr_activity`. Do NOT merge
  (no merge rule given); fix red CI yourself (max 3 rounds per failure).

## BS1 — Khảo sát tuần 3 (size M: coder + checker at 2 milestones)
Goal: three weeks after results are published, each placed student answers a short survey about the club
they actually attend (satisfaction 1–5, "would choose again" yes/no, optional comment ≤ 300 chars).
Admin sees aggregates only, hidden under 5 answers (same threshold as C3 `thong_ke_phan_hoi`).
- Model on C3: `web/neon/migrations/20261213160000_c3_phan_hoi.sql`, `web/src/lib/phan_bo/phan_hoi.ts`,
  `tests/test_c3_phan_hoi.py`. Open window = published_at + 21 days → + 14 days (constants, documented).
- Surface: student to-do list (`web/src/lib/viec_can_lam`) + bell notice (`web/src/lib/thong_bao`).
- RLS: student writes only own row, once (update allowed while window open); admin/teacher read aggregates only.
- Data is REAL answers (not simulated); never feed it into priority (rule 2).
- Lots: L1 schema+RLS+test; L2 student form + to-do; L3 admin aggregate + per-club breakdown (optional).

## BS2 — Vòng 2 cho học sinh chưa có CLB (size L: lead + coder + checker; invariants 1–5)
Goal: after round 1 is published, admin opens round 2: students with NO club submit a new ranked list over
clubs that still have free seats; the kiosk engine runs on residual capacity; admin previews, then publishes.
- Engine path: `web/api/phan_bo/chay.py` (`xep`), `web/src/lib/phan_bo/chay.ts` (`xepThu`), C1 migration.
- Invariants: round-1 seats are FIXED; priority inputs unchanged (same scores, SAME locked STB/seed as round 1);
  priority never uses round-1 outcome or rank; pipeline backup → validate → lock STB → solve → verify → write in
  one transaction; run history append-only (a round-2 run is a new run row with `vong = 2`, never an update).
- Default scope: only students with no seat. Students placed outside their list ("xếp ngoài nguyện vọng") are
  Needs Truong (giving up a seat creates chains; propose options in the PR).
- Waitlist (C6) interplay: a round-2 seat is taken from free capacity only; offers already sent stay valid.
- Lots: L1 schema + RLS + residual-capacity function + tests; L2 student round-2 form; L3 admin run/preview/
  publish + result page reason text; L4 (optional) fairness board shows round label.

## BS3 — Biên bản bốc thăm, phiếu giải trình, báo cáo tổng hợp (size M)
Goal: three printable documents (browser "Lưu PDF", same approach as C5 print views; no new runtime dep):
1) lottery record per run: seed, STB lock time, hash, who ran it, counts decided by lottery vs data;
2) per-student explanation slip from `reason_code` (reuse `web/src/lib/phan_bo/ly_do.ts`);
3) term summary: NV1 %, top-2 %, unplaced, waitlist, appeals, feedback (reuse D1 `docCongBang`, C3, C4).
- Model on `web/src/lib/phan_bo/danh_sach.ts` + `web/src/components/danh_sach/DanhSachXepView.tsx` (print CSS).
- Access: admin all; teacher own club; homeroom own class; student only own slip.
- Lots: L1 data functions + tests; L2 three print views; L3 links from admin run page and student result.

## BS4 — So sánh giữa các học kỳ (size M)
Goal: admin page comparing the school's terms side by side: NV1 %, top-2 %, unplaced %, lottery-decided %,
satisfaction (C3), appeals count, per-club demand trend. Simulated runs labelled «mô phỏng».
- Reuse D1 (`web/src/lib/phan_bo/cong_bang.ts`, its migration) — read published runs only, one per term.
- Read-only; no new write paths. A SQL view/function only if needed (timestamp reserved).
- Lots: L1 data function + tests; L2 page with table + small-multiple charts (follow the `dataviz` skill);
  L3 (optional) CSV/XLSX export via `web/src/lib/xuat/xlsx.ts`.

## BS5 — Dùng khi mất mạng (second half of F6/D3; size M)
Goal: a service worker so the installed app opens offline: precache the static shell, fonts, icons and an
offline page in VI/EN that says what works offline.
- PRIVACY default: never cache authenticated HTML or API responses (shared school devices); cache-first only
  for `/_next/static/*` and icons; network-first with offline fallback for navigations.
- No new runtime dependency unless needed; if you add one (e.g. serwist), pin it, commit the lockfile, name it
  in the PR. Update the comment in `web/src/app/manifest.ts`. Versioned cache name; old caches deleted on activate.
- Tests: unit test of the routing rules; Playwright check that an offline reload shows the offline page.
