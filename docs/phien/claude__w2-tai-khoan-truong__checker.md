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

## L2 (6138d59..5c8c3c4, W2 files only): 1 FIX

Gate run by checker (Node 22): `npm ci`, lint, typecheck clean; vitest 41/41; `next build` with sentinel secrets OK;
`check-bundle-secrets.mjs` = 15 client files clean; extra grep of `.next/static` AND `.next/server` for
`SERVICE_ROLE` and the sentinel values: no hit. `createAdminClient` has no importer yet and is `server-only`;
no client component imports supabase server/admin (boundary test + manual grep).
Open redirect: fuzzed `safeNextPath` (`//x`, `/\x`, `/%2f/x`, `/%5Cx`, `https:`, `javascript:`, tab/NUL, `///x`,
`%252f`, fullwidth slash, RLO) and resolved each against an origin: none leaves the origin; the callback and the
Server Actions only follow the sanitized path; Google `redirectTo` is built from env, not from the Host header.
Turnstile is verified server-side, fails closed without secret, token length capped. OTP code is 6 digits only.
Session is checked with `getUser()` (not the cookie), portal guard is convenience over RLS.

### FIX 4 — sign-out Server Action does not return the contract (important, small)
`sign-out/page.tsx` wraps `signOut()` in an inline `"use server"` action that `await`s it and returns nothing, so a
failed sign-out (`auth.failed`, `auth.not_configured`) is swallowed and the user believes they are signed out.
Fix: make the form use `useActionState` with a small client component (like `SignInForm`) or move the action to
`actions.ts` returning `ActionResult`, and show `errors.<code>`. Add a test that the failure is surfaced.

### Notes (no action this round; put in the L4 guide / Needs Truong)
- Turnstile is only enforced inside our Server Action. The Supabase anon key is public, so anyone can call
  Supabase Auth `signInWithOtp` directly and skip it. Real gate = enable Supabase Auth "CAPTCHA protection" and
  pass `captchaToken` (Supabase then verifies it; a token is single-use, so do not verify it twice), plus Supabase
  email rate limits. Decide in L4 (cannot be tested without a project).
- `safeNextPath` accepts `/..//host` (stays same-origin in browsers and in `new URL`); rejecting `..` segments
  would be cleaner (nit).

## L2 round 2 (5c8c3c4..f9bc4ef): PASS

Gate: lint, typecheck clean; vitest 44/44 (new `sign-out.test.ts` covers `auth.not_configured`, `auth.failed`,
redirect only on success, messages exist); `next build` with sentinels OK; bundle scan 16 client files clean and no
hit for the env var names or sentinel values in `.next/static` or `.next/server`. `SignOutForm` (client) imports
only `next-intl`, `react` and the `"use server"` action reference: nothing server-only or secret. FIX 4 closed: the
action returns `{ok, data, errors}` and the form shows `errors.<code>`. Redirect fuzz re-run: every hostile input
falls back to `/`, `/..//x` and `/.//x` now rejected too. Notes from round 1 (Supabase CAPTCHA protection) stay for L4.
