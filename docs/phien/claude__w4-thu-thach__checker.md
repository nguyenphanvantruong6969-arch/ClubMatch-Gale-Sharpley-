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
