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
