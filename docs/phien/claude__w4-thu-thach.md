# Branch handoff: claude/w4-thu-thach

Status: IN PROGRESS 2026-12-10 — L1 PASS; L2 PASS, L3 FIX 1 done (537e516); L4 coded, awaiting checker (Truong 2026-12-10: checker after L4, not per lot).

## Feature / goal
W4 (web) of `docs/ke_hoach/web/KIEN_TRUC_WEB.md` §5 (challenge part), §7.5, §10: timed entry challenges for
SELECTIVE clubs, per `docs/ke_hoach/FA_DAA_VISION.md` §7 (design, anti-rush, anti-cheat, grading, item analysis).
Teachers author, students take on their phones with server-side timing, answers auto- or hand-graded (MEDIA by two
blind graders), `final_score` 0–10 flows into W3's Sổ nhập export as the club's score column. Outcome: Google
Forms is no longer needed. Allocation itself stays in the kiosk (W5). No kiosk code change.

## Plan (written by Opus; ticked by Sonnet). Size L: lead + coder + checker every lot.

### L1 — schema, RLS, server-side timing (security core)
- [x] Migration `<ts>_w4_thu_thach.sql` (timestamp after W3's): `challenge, question, question_key, attempt,
      answer, score, grader_assignment` per KIEN_TRUC §5, with: answer keys in `question_key` (NO policy for
      `authenticated`/`anon`: service role only); `question.difficulty` (easy/medium/hard) and `bank_group`;
      `attempt.question_order uuid[]`, `per_question_started_at jsonb`, `fast_ratio`, `retake_offered`, `flags`.
- [x] Functions (SECURITY DEFINER, pinned search_path): `bat_dau_thu_thach(challenge)` = only students who listed
      the club, inside the window, one attempt (or retake when `retake_offered`); draws the student's question set
      from the bank with the same difficulty mix (FA §7.3), shuffles questions and options, stores `deadline_at`
      server-side. `luu_cau(attempt, question, response)` = before deadline + per-question limit (default 60 s),
      stamps time; `nop_bai(attempt)` = rejects after deadline + 30 s grace. Clock pauses are NOT trusted from the
      client: the server only records reconnect gaps as `flags`.
- [x] RLS matrix (extend W2/W3): student sees only own attempts and only questions of an attempt in progress (no
      key, no other bank items); teacher sees own clubs' challenges and attempts, never `question_key` via the
      browser (grading reads keys inside server functions); cross-org denied; parent sees nothing of challenges.

### L2 — teacher authoring (`/t/[org]/thu-thach`)
- [x] Builder: kinds QUIZ (MCQ + numeric answer, FA §7.1: 10–15 items, 8–12 min) and MEDIA (video ≤ 30 s or photo);
      bank by difficulty, target mix (e.g. 4/4/2), pass mark 0–10, window, per-question limit, `first_session_check`
      flag; authoring tips from FA §7.3 ("hỏi cách hiểu, không hỏi ghi nhớ"); preview as a student (no attempt row).
- [x] Validation: bank large enough for the mix; numeric answers with tolerance; MCQ exactly one key.
- [x] Import/export of a question bank as JSON (backup, reuse next term).

### L3 — student taking (`/s/[org]/thu-thach/[id]`), mobile-first
- [x] Start screen: rules, "Điểm bài này quyết định thứ tự xét của em vào CLB." (FA §7.1), first-session notice if
      flagged; one question per screen; timer shows server deadline (no countdown theatrics, DESIGN.md calm);
      saves after each answer; reconnect resumes; submit + confirmation.
- [x] Anti-rush: answer faster than the threshold (static admin value for the first term, else 10 % of the item's
      median) shows "Em trả lời rất nhanh – hãy đọc kỹ câu hỏi."; `fast_ratio > 0.3` → one retake offered (FA §7.2).
- [x] Flags only, never auto-disqualify: tab hidden (`visibilitychange` count), too-fast, reconnect gaps.
- [x] MEDIA: capture/upload on the phone (`<input type="file" accept="video/*,image/*" capture>`), size/duration
      checked server-side, private Storage bucket `challenge-media`, RLS by attempt owner + assigned graders.
- [x] Answer keys never reach the browser: test that the student bundle and every response body lack them.

### L4 — grading, item analysis, scores into the Sổ nhập
- [x] Auto-grade MCQ/numeric on submit (server). MEDIA: two independent blind graders (names hidden), mean rounded
      to integer; grader gap > 1.5 on average → warning (FA §7.5). `final_score` integer 0–10; below pass mark →
      `BELOW_PASS`; no attempt → `NOT_ATTEMPTED` (FA §7.4).
- [x] Item analysis before allocation: % correct, discrimination (top third − bottom third); discrimination < 0 →
      flagged; admin voids an item → regrade everyone (audit-logged); report items > 90 % or < 20 % correct.
- [x] Score CSV import as fallback (`student_code, club, score`), preview then one transaction.
- [x] Scores into W3's Sổ nhập export: the club's "Điểm k" column (kiosk format unchanged, invariant 7); parity test
      `tests/test_w4_diem_so_nhap.py`: web scores → export → kiosk import → `run_pipeline` gives the same
      `match_results` as the kiosk fed the same scores directly (3 seeds); BELOW_PASS/NOT_ATTEMPTED mapped the way
      the kiosk expects (find it in `so_nhap.py` by name, do not invent a code).
- [x] CHANGELOG, TIEN_DO, registry W4 state, Vietnamese summary.

## Acceptance
RLS matrix incl. W4 green (no key leak, one attempt, deadline enforced server-side); parity test green;
`web.yml` + `tests.yml` green; checker PASS every lot; lead does one full take on a 360 px phone + one MEDIA grading.

## Decisions and gotchas
- No new libraries (W0 + W2 set). Timer and capture with platform APIs only.
- Score feeds Tier-1 priority in the kiosk (−score then STB). Invariant 2: priority may read the score, never rank
  or a previous run; nothing in W4 writes rank-derived data into `score`.
- Academic integrity: FA §7.4's simulation percentages are simulated; never show them to students as facts.
- Parallel branches: W3 L3/L4 still in progress. Before every lot:
  `git fetch origin claude/w3-hoc-ky-dang-ky && git merge --no-edit FETCH_HEAD` (W3 already carries W1/W2 merges);
  keep both key sets in `messages/*.json`; W4 migration timestamp must sort after every W3 migration.
- Storage, live media capture and real grading need the Supabase TEST project (Needs Truong); everything else
  is tested on local Postgres 16 like W2/W3.

## Sessions
| Role | Model | Session id | Notes |
|---|---|---|---|
| lead | Sonnet | session_01VfPzNtz2M9CRn9A8V4mHQq | this session |
| coder | Sonnet | session_01VfPzNsug7x639QmWELYxas | |
| checker | Sonnet | session_01VfPzNsSpbTdHEaVLjoXf16 | |

## Needs Truong
- [ ] Supabase `clubmatch-test` (shared with W2/W3) for live media upload checks.
- [ ] Live check of the grader signed video URL (`kyUrlMedia`) and a full MEDIA grading pass against the Supabase TEST project.
- [ ] Static "too fast" threshold for the first term (default proposed: 3 seconds per item).

## Current state
- L4 FIX 3 done (round 2): `nhap_diem_csv` on MEDIA is school-admin only and checks club/permission before student lookup; `w4_cham_xong` ignores `import` scores (migration `20261212110000_w4_l4_fix_csv_media.sql`).
- L4 FIX 1+2 done (round 1): migration `20261212100000_w4_l4_fix_an_danh.sql` makes MEDIA identity/clip paths/scores invisible to non-admin staff until all submitted attempts are scored; `docNguonXuat` settles expired attempts via `chot_qua_han_hoc_ky` before reading scores. Nit left: `chotQuaHan` still runs in the results page render (harmless, idempotent).
- L4 coded (coder, awaiting checker): migration `20261212090000_w4_l4_cham_diem.sql` (grading, finaliser, blind MEDIA queue, item analysis, void + regrade, CSV import, pass_mark <-> `setup_answers.diem_san` sync triggers); web `lib/thu_thach/{diem,cham_diem,api_diem}.ts`, `NhapCsv.tsx`, pages `/t/[org]/thu-thach/[club]/{ket-qua,cham}`, `api/thu-thach/nhap-diem`; So nhap export reads `score` and `challenge.pass_mark` (`lib/hoc_ky/du_lieu.ts`). Tests: `tests/test_w4_l4.py` (82), `tests/test_w4_diem_so_nhap.py` (parity, 3 seeds), `web/tests/thu_thach_diem.test.ts`. Report: `docs/ke_hoach/BAO_CAO_SOAT_MA_W4_L4.md`.
- Decisions: score of a retaker = latest SUBMITTED attempt; `import` scores are never overwritten by auto grading; BELOW_PASS exports the real score (kiosk applies `diem_san`), NOT_ATTEMPTED exports a blank cell; item flags too_easy/too_hard need >= 5 attempts that saw the item, discrimination needs >= 6 submitted attempts; void is school-admin only; grading/import/void allowed in phases OPEN..DEMAND_REVIEW only. Grader blindness is by API shape (`hang_doi_cham` returns no student data); a club teacher can still read rosters through RLS.
- Open observation: `docNguonXuat` (W3) and the new score read do not paginate; a PostgREST `max_rows` (default 1000) can truncate `preference`/`score` for large schools. Not fixed here (W3 export scope).
- L3 coded (coder): student side `web/src/lib/lam_bai`, `components/lam_bai/LamBai.tsx`, `app/[locale]/s/[org]/thu-thach/**`, bridge `app/api/lam-bai/[hanhDong]`, SQL `20261211110000_w4_l3_lam_bai.sql` (server_now, `fast`, `bao_co`, MEDIA checks, bucket + storage policies). Walked at 360 px with Chromium against a fake PostgREST (scratch scripts, not committed). Not done: live Storage upload/grading (needs the Supabase TEST project).
- For L4: attempts past deadline+30 s that were never submitted still have `submitted_at is null`; grading must treat them as submitted (use saved answers). `answer.auto_score` exists but nothing fills it yet. Student `luu_cau` never reveals correctness.
- L2 coded (coder, awaiting checker): teacher authoring under `web/src/lib/thu_thach`, `components/thu_thach`, `app/[locale]/t/[org]/thu-thach`, export route `app/api/thu-thach`. Keys are read ONLY in `lib/thu_thach/dich_vu.ts` (service role) after `challenge_manage`; student code must never import `lib/thu_thach/{dich_vu,du_lieu,ngan_hang}` (`tests/thu_thach_khoa.test.ts` enforces). L3 can reuse the pure draw logic only by re-implementing it student-side from SQL output: students get questions from `bat_dau_thu_thach`/`lay_de_thi`, never from `ngan_hang.ts`. Open for L4: reconcile `challenge.pass_mark` with W3 `club.setup_answers.diem_san` and the PRECHECK->OPEN check that still reads `setup_answers`.
- L1 coded (coder, awaiting checker): migration `20261211090000_w4_thu_thach.sql`, `tests/test_w4_rls.py` (156 cases), `web.yml` runs it.
- Design notes for L2–L4: attempt questions advance strictly in `question_order`; a per-question timeout stores `answer.timed_out`
  and returns `het_gio_cau`. Keys are written only by `soan_cau_hoi`; L2's teacher UI must read keys via a SERVER route (service role,
  checking the session user manages the club), never from the browser. `answer` is readable by managers only; students read their own
  responses via `lay_de_thi`. Attempts never submitted after deadline+30 s stay `submitted_at is null`: L4 must grade them from saved
  answers (add a service-role finaliser). `challenge.fast_threshold_ms` default 3000 (null = 10 % of median, needs >= 5 samples).
  New error codes still need web i18n text (list in CHANGELOG).

## Session log (append only)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-10 | Opus | Plan L1–L4, protocol | size L, base W3 @ 41b9b74 |
| 2026-12-10 | Sonnet | L3 FIX 1 (537e516), L4 coded and pushed | checker next |
