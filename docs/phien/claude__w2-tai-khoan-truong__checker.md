# W2 checker verdicts

## L1 (5d69de9..ea1b7d3): 2 FIX

Run: `python3 -m pytest tests/test_w2_rls.py` = 258 passed (coder's matrix). Structure OK: RLS on every table,
SECURITY DEFINER functions pin `search_path`, anon has no grants, `audit_log` append-only even for service_role
(DELETE/TRUNCATE rejected), invite `code` not written to audit, member cannot raise own role/status/org_id, pending
admin cannot approve, admin of one school cannot change status/slug or touch another org's rows.
Own attacks (scratch script, not committed): forged `org_id` on self-insert (blocked), student reading other
students/profiles (blocked), parent p1 of s1 only sees s1 (blocked from s2). Two attacks succeeded:

### FIX 1 — cross-org read of any user's profile (important)
`school_admin` of O1 can read `profile` (full_name, dob_year of a minor) of a student in O2:
1. `insert into guardian_link values (<a1>, <s3 of O2>, <O1>, now())` succeeds (insert policy checks only the
   admin role of `org_id`; `verified_at` may be set on insert; the student need not belong to `org_id`), then
   `profile_select` guardian branch returns s3's profile (that branch does not check org membership).
2. Same result by `insert into membership (O1, <s3>, 'student', 'active')`, then `is_admin_of_member(s3)` is true.
Fix: guardian_link insert/update `with check`: `verified_at is null` unless admin AND the student has an active
`student` membership in `org_id`; profile guardian branch must also require that membership; membership insert by
admin only with `status='invited'` and `is_admin_of_member` ignoring `invited`/`pending` rows (user joins by
redeeming, L3). Add matrix cases for both attacks (O1 admin vs O2 student).

### FIX 2 — consent evidence can be forged (important)
Student s1 inserts `consent(user_id=s1, org_id=O1, subject_user_id=s1, kind='parent')` and it is accepted: parent
consent for a minor can be self-asserted, defeating the L3 "parent consent for under-18" gate.
Fix: `kind='parent'` insert only when `is_guardian_of(subject_user_id, org_id)`; for `tos`/`privacy`
require `subject_user_id is null`. Add a matrix case.

### Nits (no action required now)
Invite code is 40 bits (10 hex chars): rely on L3 rate limiting + expiry. `organization` DELETE grant is
harmless (policy PA only).

## L1 round 2 (ea1b7d3..9c2bb3a): 1 FIX

Matrix 276 passed. Original FIX 2 closed (forged parent consent rejected). Original direct attacks of FIX 1
(forged guardian_link, direct `active` membership insert) now rejected. But FIX 1 is still reachable:

### FIX 3 — `invited` guard bypass via `left` (important)
`guard_membership_update` only blocks an admin moving `invited -> non-left`. The admin can chain it:
`insert membership(O1, <s3 of O2>, 'student', 'invited')` -> `update set status='left'` -> `update set status='active'`
(`left -> active` is unrestricted). Result: `select full_name, dob_year from profile where user_id = <s3>` returns the
O2 student's profile, and a verified `guardian_link` can then be inserted for that student (profile count = 1).
Fix: an admin (non-PA, not the row's owner) may not move any row to `pending`/`active` unless the owner accepted it
before. Simplest: `joined_at` is set (by a trigger, not client-writable) only when the owner accepts
(`invited -> active`, or PA approval), and the admin may set `left -> active` only when `old.joined_at is not null`;
admin may also not set `invited -> left -> ...` as a path (covered by the same rule). Add matrix cases for the
chain `invited -> left -> active` and `invited -> left -> pending` (O1 admin vs O2 student).

## L1 round 3 (9c2bb3a..a130314): PASS

Matrix 287 passed. Re-ran all attacks: `invited -> left -> active`, `invited -> left -> pending`, `invited -> pending`,
admin writing `joined_at`/`left_at` on insert or update, insert `left`/`invited` with `joined_at`, forged
`guardian_link`, forged parent consent, self-promotion/self-approval by a pending admin, member re-activating
themself after leaving: all rejected. Admin O1 still cannot read an O2 student's profile after every chain.
Remaining legal paths are intentional: owner `invited -> active`; admin `pending -> active`; admin `left -> active`
only when the member really joined (`joined_at` set by trigger). No other `status`/`joined_at` path found.
