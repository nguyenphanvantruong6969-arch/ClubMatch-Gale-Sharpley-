# W4 checker verdicts

## L1 (04306c4..25d202d): FIX 1

Ran myself: `tests/test_w2_rls.py tests/test_w3_rls.py tests/test_w4_rls.py` (W4: 156 passed; W2+W3: 707 passed), web gate in `web/`:
`npm ci`, lint, typecheck, `npm test` all clean. Not run: `npx next build`, kiosk `kiem_nhanh.py`.

Passed against §2 L1 focus: `question_key` has RLS, no policy, no privilege for anon/authenticated and no view/RPC returns it;
one attempt per student (retake only when `retake_offered`); start outside window / unlisted club / not-OPEN rejected; `nop_bai`
after deadline+30 s rejected; per-question limit in SQL (`luu_cau`); 50-draw mix test present; RLS on all 7 tables.

### FIX-1 (important): `soan_cau_hoi` cannot edit an existing question
`update public.question set kind = kind_, body = body, ...` (migration, `soan_cau_hoi`): `body` is both a plpgsql variable and a
column, and the surrounding `exception when others` turns the error into `cau_hoi_khong_hop_le`. Probe (scratch test, c1 = staff of
club S1's challenge): create an mcq via `soan_cau_hoi`, then call it again with `{"id": <qid>, ...}` and a new body, so
result = `{"ok": false, ... "cau_hoi_khong_hop_le"}` and the row keeps its old stem/difficulty. L2's builder needs edit, and no test covers
the `id` path. Fix: rename the variable (e.g. `v_body`) and add a test that edits by id (stem, difficulty, key all change) and one that
a failed edit does not leave a stale `question_key`.

### Nits (no FIX needed, coder may fold in)
- `challenge_select` lets a student read `fast_threshold_ms` and `mix` of their own club's challenge; the anti-rush threshold is
  visible via the REST API. Consider hiding it (column grant or only via `lay_de_thi`).
- `bank_group` and `difficulty` of questions in the student's own attempt are readable via `question_select` (no key leaked).
- `soan_cau_hoi`'s blanket `exception when others` hides real errors; narrow it to the check/cast codes.
- Open from the soat-ma report (not blocking L1): an unsubmitted attempt past deadline+30 s stays `submitted_at is null`; L4 must settle it.

## L1 re-check (6135ae7..04d0dfe): PASS

FIX-1 resolved: variable renamed `v_body`, exception handler narrowed to check/cast codes, three new tests (edit by id changes stem,
difficulty, key; failed edit keeps old row and old key; cross-challenge edit refused). My own edit-by-id probe now returns ok.
`tests/test_w2_rls.py tests/test_w3_rls.py tests/test_w4_rls.py`: all green (863 + 3 new, plus the probe). Nits from the first
verdict (students can read `fast_threshold_ms`/`mix`; L4 must settle expired unsubmitted attempts) remain open and are not blocking.

## L2 (1fe5510, teacher authoring): PASS

Ran myself (head b8c636b, local Postgres 16 like the `rls` job): `tests/test_w2_rls.py tests/test_w3_rls.py tests/test_w3_l4.py tests/test_w4_rls.py
tests/test_w4_l3.py` = 921 passed; in `web/`: `npm ci`, `npm run lint`, `tsc --noEmit` clean, `npm test` = 28 files / 376 tests passed;
`npx next build` OK.

Passed against §2 L2 focus:
- Bank validation (`ngan_hang.ts` `kiemTraCau`, `kiemTraNganHang`): per-difficulty group count vs mix uses the same rule as the SQL draw in
  `bat_dau_thu_thach` (one question per `bank_group`, per difficulty; voided excluded); MCQ needs 2-6 non-blank distinct options and exactly one
  in-range `choice`; numeric needs a finite value and a finite tolerance >= 0 (`1e999`, `abc` rejected); QUIZ rejects `upload`, MEDIA rejects non-upload;
  the SQL (`soan_cau_hoi`, `guard_challenge` mix trigger, `guard_question`) re-checks all of it, so the client rules are not the only wall.
- Preview (`xem-thu/page.tsx`): only `docThuThach`, `challenge_manage`, `docCauHoi` (selects), never `bat_dau_thu_thach` or any write; keys replaced by dummies.
- JSON export/import: `xuatJson` -> `docJson` round-trips (ids dropped, sort kept); import is all-or-nothing on validation (any bad question, wrong `loai`,
  oversize, > 300 questions, non-string group all reject with `vi_tri`); export route checks `challenge_manage` with the CALLER's token before the
  service-role read.
- No key path to students: `dich_vu.ts` is imported only from `/t/` pages and `api/thu-thach/`; `tests/thu_thach_khoa.test.ts` scans imports; `.next/static` has
  no `answer_key`, `question_key`, `service_role`, `dich_vu` or `ngan_hang` string.

Nits (no FIX):
- `nhapNganHang` writes in batches of 10 via separate RPCs: a mid-import server error leaves a partial import (reported with `da_nhap`). Acceptable, but say so in the UI text.
- Re-importing the same file creates duplicates by design (ids are dropped); a hint on the import form would help.
- `soan_cau_hoi` `body` is free-form JSON for direct RPC callers; only the teacher can put extra keys there, so no student leak, but the student bundle would show them.

## L3 (b8c636b, student taking): FIX 1

Ran myself: the same SQL matrix (921 passed incl. `tests/test_w4_l3.py`), web gate (lint, tsc, 376 tests), `npx next build`, grep of `.next`,
and a scratch Playwright harness (not committed; `LamBai` bundled with rolldown, `/api/lam-bai/*` mocked with `page.route`, 360 x 740 viewport).
Not run: live Supabase Storage upload (no Supabase here; the policies and `media_kiem_tra` are covered by the stub-storage SQL tests only), kiosk `kiem_nhanh.py`.

Passed against §2 L3 focus:
- Keys absent: `.next/static` and `.next/server/app` contain no `answer_key`/`question_key`; `w4_de_thi` returns only `id, kind, points, body, response, timed_out,
  answered` with options re-ordered as `{id, text}`; `luu_cau`/`nop_bai`/`bao_co` return counters, `fast`, `server_now`, `fast_ratio`, `retake_offered`; `api/lam-bai`
  and `lib/lam_bai/*` import nothing from `lib/thu_thach/*` (test enforces it); `question_key` still has no grant.
- Resume: page is read-only; an unsubmitted attempt resumes via `lay-de`, deadline and current question start come from the server (`server_now` skew,
  `conLaiGiay`), no client-side clock decisions; expired attempt falls through `nop-bai` -> `qua_han_nop` -> "het gio" screen.
- Fast reminder and retake follow FA §7.2: `fast` per answer vs `nguong_nhanh_ms`; `nop_bai` sets `fast_ratio`, `retake_offered` only if QUIZ, attempt 1, ratio > 0.3 and
  `now < closes_at`; never more than one retake. Flags (`too_fast`, `tab_hidden`) are only written, nothing reads them, `bao_co` only increases and never blocks.
- MEDIA server side: `media_kiem_tra` checks path pattern `<attempt>/<question>/<name>`, media type, declared duration <= 30 s, and (from `storage.objects`) size <= 30 MiB, MIME allow-list and
  video/photo match; no `storage` schema = closed; bucket private with `file_size_limit` and `allowed_mime_types`; insert policy only for the owner's unsubmitted, in-time MEDIA attempt and a question in `question_order`;
  select for owner/grader/admin; no update/delete policy. Duration is client-declared (documented), size and MIME are not.
- 360 px: no horizontal overflow on the intro and MCQ screens; keyboard walk Tab -> Enter (start), Tab to the radio, Space to select, Tab to "Luu va sang cau tiep" works; focus order sane.

### FIX-1 (important): `lay-de` is called without an attempt id, so recovery after a lost response leaves the student stuck
`web/src/components/lam_bai/LamBai.tsx`, `taiDe`: `goi("lay-de", { attempt: luot?.id })`. `luot` is the attempt known when the PAGE was rendered: it is `null` for a
student who pressed "Bat dau" in this visit (and the OLD attempt-1 id for a student who retook in this visit).
Repro (scratch Playwright, 360 px): start, pick an answer, press save; the first `luu-cau` request is dropped after the server stored it (response lost) -> "Mat ket noi" + "Thu lai";
press "Thu lai" -> server answers `da_tra_loi` -> `luuCau` takes the `sai_thu_tu`/`da_tra_loi` branch and calls `taiDe("lay-de")` -> request body is `{}` -> API returns
`400 du_lieu_sai` -> the screen stays on question 1 with the "Mat ket noi" notice (`mat` is never cleared on that branch) and every further save repeats `da_tra_loi`. Only a page reload recovers.
The same branch fires after any `sai_thu_tu`, and after the `online` event. Retake variant: `luot.id` is the submitted attempt 1, so `lay-de` returns attempt 1 (submitted) and the screen jumps to "da nop" while attempt 2 is running.
Suggested fix: use the attempt the component actually holds, `deRef.current?.attempt_id ?? luot?.id`, in `taiDe` (also clear `mat` when the branch starts), and add a component-level test
(or a pure helper test) for "retry after lost response -> da_tra_loi -> lay-de carries the current attempt id -> next question shown".

Nits (no FIX needed, coder may fold in):
- The fast reminder is lost when the fast answer is the LAST question (screen goes to confirm, which shows only the time-out notice).
- `challenge_select` still exposes `mix`, `pass_mark`, `fast_threshold_ms` to students over REST (L1 nit, still open); the `fast` flag per answer lets a student infer the threshold anyway, so low value, but hiding the columns would match the comment in `lam_bai/du_lieu.ts`.
- FA §7.3 says the clock stops while offline; the branch decision (server clock, no trusted pauses) differs on purpose. Per-question timer keeps running while offline: a long outage can time out several questions on the next save. Make sure the intro copy says so (`gioiThieu.matMang`).
- No limit on number of uploaded files per question/attempt (signed upload token is valid for 2 h): minor storage abuse; consider a per-attempt count in `media_upload_ok`.
- Unsubmitted attempts past deadline + 30 s are still not settled (L4).

## L3 re-check (4c9d5e8..537e516): PASS

Re-ran my scratch Playwright repro (360 px, `LamBai` bundled from the pushed tree, `/api/lam-bai/*` mocked): first `luu-cau` response dropped, press "Thu lai",
server answers `da_tra_loi`. Now `lay-de` carries `{"attempt": "<current id>"}` (`idLuotHienTai`: the attempt held in memory wins over the page-render `luot`), `mat` is cleared at the start of
`taiDe`, and the screen advances to question 2 with no stale "Mat ket noi" notice. The retake path uses the same helper (in-memory attempt after `bat-dau`), covered by the new
`web/tests/lam_bai_lay_de.test.ts`; I did not drive a full retake in the browser harness. The fast reminder now also shows on the confirm screen (my L3 nit). Web gate: lint, tsc clean, 394 tests passed.

## L4 (537e516..4296462): FIX 2

Ran myself (on a clean `git archive` of 4296462, because my worktree index was stale: the coder shares the branch ref): RLS matrix `test_w2_rls, test_w3_rls, test_w3_l4, test_w4_rls, test_w4_l3,
test_w4_l4, test_w4_diem_so_nhap` = 1011 passed (parity test not skipped; openpyxl present); web `npm test` 394 passed, lint and tsc clean. A scratch probe (not committed) covered the grader's REST/RPC view.
`git diff --stat 356736f..4296462 -- ':!web' ':!tests' ':!docs' ':!.github' ':!CHANGELOG.md'` is empty: no kiosk product file changed.

Passed against §2 L4 focus:
- Void/unvoid (`huy_cau_hoi`): admin only, only mcq/numeric, only OPEN..DEMAND_REVIEW; `w4_cham_lai_thu_thach` regrades EVERY submitted attempt of the challenge (older attempts do not overwrite a newer retake score;
  `import` scores are never overwritten), `audit_log` row with before/after, reason and `regraded` count; restoring returns old scores (tests present and green).
- Grading: QUIZ `round(10*got/tot)` over non-voided points, unanswered/timed-out = 0, numeric within tolerance; MEDIA mean of two graders with round-half-away (7,5 -> 8), final only when both scored;
  `final_score` clamped to an integer 0..10; BELOW_PASS / NOT_ATTEMPTED / IN_PROGRESS / PENDING are derived in `bang_diem_thu_thach`, never stored. Gap warning = mean gap > 1.5 over complete pairs.
- Internal `w4_*` functions have no EXECUTE for authenticated/anon; `nop_bai` grades on submit; students cannot read `score`/`answer`.
- CSV: preview writes nothing, per-line errors, one transaction, any error means nothing written (`csv_co_loi`), audit row, staff limited to their own clubs, phase-gated; it reads `preference` only to check the club is listed (no rank).
- `pass_mark` <-> `setup_answers.diem_san`: `challenge_dong_bo` (after insert/update of pass_mark, kind on challenge) writes club; `club_giu_diem_san` (before update on club) only reads challenge and edits NEW. No write back to challenge, so no loop.
- Parity test really runs two independent kiosk pipelines (kiosk `dk_*` direct entry vs Postgres-graded scores -> `xuat.py` -> `import_so_nhap`) for 3 seeds and compares `match_results` and STB, plus a guard test that changing one score changes the So nhap. Caveat (nit): the score -> JSON mapping inside the test is a Python copy of `banDoDiem`, not the TS code (the TS has its own unit test).
- No rank-derived data is written to `score` (invariant 2).

### FIX-1 (important): MEDIA grading is not blind; a grader can map clips to student names
A grader is a `club_staff` of the club, hence `challenge_manage` is true for them. Probe (as g2, `set local role authenticated`, two submitted MEDIA attempts, g2 assigned to both):
`select membership_id from attempt where challenge_id = <MEDIA>` returns the `membership_id` of ALL attempts of the challenge (not only assigned ones); `select count(*) from answer` returns every clip path (`answer_select` is `attempt_manage`);
and `public.bang_diem_thu_thach(<MEDIA>)` returns `[{"membership_id": ..., "student_code": "S001", "full_name": "u03", "class_name": ..., "status": "PENDING"}, ...]`.
Joining `attempt.id/membership_id` with `bang_diem_thu_thach` de-anonymises every clip before grading. `hang_doi_cham` itself is clean (codes B001.., no names), so the unit test passes, but the guarantee in W4_GIAO_THUC §2 ("grader cannot see names") does not hold through REST/RPC.
Suggested fix (new SQL migration): for MEDIA challenges, make `attempt_select` / `answer_select` / `score_select` return rows to non-admin staff only once grading of that attempt is complete (or never, using `hang_doi_cham` plus a results RPC), and make `bang_diem_thu_thach` omit `membership_id`, `student_code`, `full_name`, `class_name` for non-admin callers on MEDIA while any attempt is still ungraded. Add a test that selects `attempt`, `answer`, `score` and calls `bang_diem_thu_thach` as a grader and asserts no membership id or name is reachable before both scores exist.

### FIX-2 (important): abandoned attempts are graded only if someone opens the results page
`w4_chot_qua_han` (settles unsubmitted attempts past deadline + 30 s and grades them from saved answers) is called only from `chot_qua_han` (RPC), `phan_cong_cham` (MEDIA) and `chotQuaHan` in `ket-qua/page.tsx`. The So nhap export path
(`hoc_ky/du_lieu.ts` `docNguonXuat`) just reads `score`, and no cron or trigger settles them. So a QUIZ attempt that was started but never submitted yields no `score` row, and the export treats the student as "did not take it" unless a teacher happened to visit the results page first.
Suggested fix: settle in the export path (call `chot_qua_han` for each SELECTIVE challenge of the term at the start of `docNguonXuat`, or add a term-level RPC and call it from the "export So nhap" action and on the phase change into the ranking stage), with a test that an expired unsubmitted attempt with saved answers gets a score in the exported So nhap without opening the results page.

Nits (no FIX needed):
- A retake that is started and abandoned is auto-closed and its (lower) score replaces attempt 1's score; FA §7.2 says "no retake -> keep attempt 1". Decide whether starting but abandoning should keep the better score.
- MEDIA with only one grader score, or fewer than two staff, leaves the student without a score, and the export silently treats it as not attempted; a warning in the export summary would help.
- `chotQuaHan` writes inside a page render (a GET with side effects); acceptable, but see FIX-2 for a better place.

## L4 re-check (6cf820e..a471a6f): FIX 1

Ran myself on a clean `git archive` of a471a6f: RLS/W4 set (`test_w2_rls, test_w3_rls, test_w3_l4, test_w4_rls, test_w4_l3, test_w4_l4, test_w4_diem_so_nhap`) = 1020 passed; web `npm test` 395 passed, lint and tsc clean.

Original FIX-2 (abandoned attempts): RESOLVED. `docNguonXuat` now awaits `chot_qua_han_hoc_ky` before any score read; the RPC is term-admin only, loops only over challenges where `w4_con_cham_duoc` (OPEN..DEMAND_REVIEW), so after ALLOCATED it settles 0 and writes nothing; the manager RPC `chot_qua_han` has the same gate. Tests `test_chot_hoc_ky_cham_luot_bo_do_cua_admin` (expired unsubmitted attempt with 4 saved answers exported as 8|auto) and `..._quyen_va_giai_doan` (c1, s1, p1, a2, o1 refused; no score after ALLOCATED) pass.

Original FIX-1 (MEDIA blind): mostly resolved. Scratch probe on a MEDIA challenge with two submitted attempts and no grading yet (`set local role authenticated`):
- assigned grader g2: `attempt` 0 rows, `answer` 0 MEDIA rows, `score` 0, `bang_diem_thu_thach` has `student_code`/`membership_id` null and `full_name` '' (shuffled order);
- non-grader teacher c1 (staff of the same club): same blind view (the 45 `answer` rows he sees are the QUIZ club he manages; QUIZ unchanged);
- admin a1: sees both attempts, answers, codes and names from the start; students still read their own attempt. `media_read_ok` for storage objects is unchanged (own student, ASSIGNED grader via `attempt_grader`, term admin) and the object path holds only the attempt id, so listing/signing exposes no name.

### FIX-1 (important): a grader can trigger "grading complete" early with `nhap_diem_csv` and unblind everything
`w4_cham_xong` is true once every submitted MEDIA attempt has ANY `score` row, and `nhap_diem_csv` lets any club staff (`challenge_manage`) write `source = 'import'` scores for their own club. Probe: as g2 (assigned grader, nothing graded), call
`nhap_diem_csv(<term>, '[{"student_code":"S001","club":"SX","score":"5"},{"student_code":"S002","club":"SX","score":"5"}]', true)` -> `ok`, 2 rows committed; immediately afterwards g2 reads
`attempt` (2 rows with `membership_id`), `answer` (2 clip paths) and `bang_diem_thu_thach` with `student_code`, `full_name`, `membership_id` for each, so every clip is mapped to a name. The same call is also a per-code oracle (`ma_hoc_sinh_khong_ton_tai` vs `ok`) and overwrites the real grading with unremovable `import` scores (graders cannot override `import`).
Suggested fix: make `nhap_diem_csv` refuse MEDIA challenges for non-admin callers (staff may import only for QUIZ, admin for both), and/or compute `w4_cham_xong` from graded scores only (`source in ('manual','auto')` with both graders scored, or no `import` rows), plus a test: assigned grader imports CSV for a MEDIA club before grading, then asserts `attempt`/`answer`/`bang_diem_thu_thach` stay blind and the import is refused.

## L4 FIX 3 re-check (dd16542..361b594): PASS

Ran myself on a clean `git archive` of 361b594: RLS/W4 set (`test_w2_rls, test_w3_rls, test_w3_l4, test_w4_rls, test_w4_l3, test_w4_l4, test_w4_diem_so_nhap`) = 1025 passed; web `npm test` 395 passed, lint and tsc clean.
Scratch probe (not committed) on a MEDIA challenge with two submitted, ungraded attempts (`set local role authenticated`):
- Assigned grader g2 and non-grader teacher c1 calling `nhap_diem_csv` on the MEDIA club, with an existing code (S001) and a non-existing code (ZZZ999), both preview and commit: every response is the same `khong_du_quyen` row, `n_ok` 0, nothing written (`score` 0 rows), and afterwards `attempt` 0 rows and `bang_diem_thu_thach` identity still null/empty. The club/permission check now runs before the student lookup, so no existence oracle for MEDIA; g2 on a QUIZ club he does not manage is also `khong_du_quyen`.
- `w4_cham_xong` now counts only non-`import` scores. After an ADMIN imports MEDIA scores, g2's view is still identity-blind (`student_code`/`membership_id` null) while the status/score columns show GRADED/5; no non-admin path writes `score` (select-only grant, `cham_bai` needs both graders, auto-0 only for attempts without a clip).
- Admin a1 imports MEDIA scores fine (`ok`, committed, audit row); teacher c1 on his own QUIZ club imports as before (`replaces: true`; a non-existing code still reports `ma_hoc_sinh_khong_ton_tai`, acceptable because QUIZ is not blind).

Nits (no FIX): after an admin imports every MEDIA score, non-admin staff stay blind for those attempts (identity opens only when real grades exist); that is the safe direction but say so in the UI help.
