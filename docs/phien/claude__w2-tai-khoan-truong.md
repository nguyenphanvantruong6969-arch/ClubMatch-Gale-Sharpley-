# Branch handoff: claude/w2-tai-khoan-truong

Status: IN PROGRESS 2026-12-10 — lead started; L1 next (waiting for coder). Base: `claude/w0-web-khung` @ `f1efe56`.

## Feature / goal
W2 (web) of `docs/ke_hoach/web/KIEN_TRUC_WEB.md` §4, §5 (identity part), §7.2, §10: accounts and schools. Postgres
schema + Row-Level Security for organizations, memberships, invites, parents, consent, audit log, notifications,
email quota; sign-in (Google + email OTP) with Turnstile; school sign-up → super-admin approval; student entry by
invite code, CSV import or self-sign-up + approval; parent link; consent screens. Outcome: a school can create
accounts for its students. Terms (term/club/registration) are W3, NOT here. No kiosk code change.

## Plan (written by Opus; ticked by Sonnet). Size L: lead + coder + checker every lot.

### L1 — schema + RLS + RLS tests (no account needed)
- [x] `web/supabase/migrations/<ts>_w2_dinh_danh.sql` (Supabase CLI layout, plain SQL, idempotent-safe):
      `profile, organization, membership, guardian_link, invite, consent, audit_log, notification, email_quota,
      platform_admin` exactly as KIEN_TRUC §5 (+ `platform_admin(user_id)`; no UI grants it, seeded by SQL).
      Minimal personal data: `dob_year` only, no phone, no full birth date.
- [x] Helpers: `has_role(org uuid, roles text[])`, `is_platform_admin()` — `SECURITY DEFINER`, `SET search_path = ''`,
      `STABLE`. RLS ENABLED on every table; default deny; policies per KIEN_TRUC §5 "RLS (mẫu)".
- [x] Invariants: `audit_log` append-only (trigger rejects UPDATE/DELETE, mirrors kiosk invariant 4); a member can
      never change own `role`/`status`/`org_id`; only `school_admin` of that org or platform admin approves.
      Audit triggers on membership, invite, organization (actor = `auth.uid()`).
- [x] Test harness: `web/supabase/tests/` runs on a THROWAWAY local Postgres 16 (`/usr/lib/postgresql/16/bin`
      in this container; `postgres:16` service in CI). `stub_supabase.sql` creates only what Supabase provides
      (`auth.users`, `auth.uid()` reading `request.jwt.claim.sub`, roles `anon`/`authenticated`/`service_role`).
      Tests in pytest (`tests/test_w2_rls.py`, `psycopg` is NOT installed: use `psql` subprocess) or plain SQL
      files with `DO $$ … ASSERT … $$`. Matrix: each role × each table × read/insert/update/delete, two schools
      (no cross-org read), student reads only own rows, parent reads only linked child, anon reads nothing.
- [x] CI: job `rls` in `web.yml` with a `postgres:16` service, applies stub + migrations, runs the matrix.

### L2 — Supabase client + sign-in (merge W1 L1 first: needs `[locale]` routing)
- [x] `@supabase/supabase-js` + `@supabase/ssr` (approved as part of Supabase, see Decisions). `web/src/lib/supabase/`
      server + browser clients; service-role client ONLY in server files (`import "server-only"`).
- [x] `/dang-nhap`: Google button (primary), email OTP (6 digits, one input, `autocomplete="one-time-code"`),
      Turnstile on the email form, verified server-side (`/api/turnstile` or in the Server Action). Cloudflare's
      published TEST keys in `.env.example` and tests; real keys = Truong.
- [x] `/dang-xuat`, session refresh middleware, redirect to the right portal by role (`/s/[org]`, `/t/[org]`,
      `/a/[org]`, `/super`), empty placeholder pages for each portal.
- [x] Contract `{ok, data, errors:[{code, params}]}` for every Server Action; web error codes in
      `web/messages/*.json` under `errors.*` (kiosk `i18n_errors.py` untouched, decided in W0).

### L3 — schools, invites, CSV, parents, consent
- [ ] Public `/dang-ky-truong`: school sign-up (Turnstile) → `organization.status=pending` + `school_admin`
      membership `pending`; `/super`: list pending, approve/suspend, quota view (email sent today, DB size).
- [ ] School must upload the signed data-consent document (Storage bucket `consent-docs`, private, RLS by org)
      before student entry opens (`data_consent_signed_at`).
- [ ] Admin `/a/[org]/thanh-vien`: invite codes (role, max uses, expiry; 10-char random, redemption rate-limited,
      Turnstile), CSV import of students `student_code, full_name, class_name, email` (NEW web-only file, not the
      kiosk CSV contract of invariant 7; preview + row errors before commit, one transaction), approve self-sign-ups,
      optional email-domain auto-approve (`org.settings.auto_domain`).
- [ ] Parent link: student generates a one-time code; parent redeems → `guardian_link` pending until school or
      student confirms. Consent screens: ToS/privacy for all, parent consent for under-18 (`consent` rows,
      versioned). Data export (JSON) and deletion request for a user's own data.
- [ ] In-app notifications (bell, unread count, mark read); `audit_log` viewer for school admin.

### L4 — email quota, ops docs, load test
- [ ] Email queue: `notification.emailed_at` + `email_quota` with a hard daily cap (default 280 of 300), priority
      OTP > result > reminder; sending via Brevo SMTP/API only from a server route, key from env.
- [ ] `docs/ke_hoach/web/W2_HUONG_DAN_SUPABASE.md` (Vietnamese, numbered clicks): apply migrations to
      `clubmatch-test`, Google OAuth client, Brevo SMTP in Supabase Auth, Turnstile keys, Vercel env vars, seed
      `platform_admin`. `.env.example` lists every variable, no values.
- [ ] `web/tai/k6_dang_ky.js` (k6 script, run by Truong against TEST only); not in CI.
- [ ] CHANGELOG, TIEN_DO, registry W2 state, Vietnamese summary.

## Acceptance
RLS matrix green locally and in CI; `web.yml` + `tests.yml` green; checker PASS every lot; no service-role key
reachable from client bundles (grep the `.next` output); every Server Action returns the contract.

## Decisions and gotchas
- New libraries approved with this plan as part of the Supabase choice: `@supabase/supabase-js`, `@supabase/ssr`,
  `server-only`. Supabase CLI NOT required (tests use plain Postgres + stub). Anything else → Needs Truong.
- No Supabase project yet: everything must be testable without one. Live sign-in, Google, Brevo, Storage upload
  are checked only after Truong creates `clubmatch-test` (Needs Truong); mark those boxes "verified live" separately.
- RLS is the security boundary; UI checks are convenience only. Never trust `org_id` from the client.
- Minors: collect the minimum; no phone, full birth date, address or photo of students.
- W1 is being built in parallel on `claude/w1-trang-gioi-thieu` (shell, `[locale]` routing, messages). Before L2
  and every later lot: `git fetch origin claude/w1-trang-gioi-thieu && git merge --no-edit FETCH_HEAD`; resolve
  `messages/*.json` by keeping both key sets. Never rebase or force-push.

## Sessions
| Role | Session id | Model | State |
|---|---|---|---|
| lead | session_01YVAyu2sYfgMTPwFJp5qnEX | sonnet | running |
| coder | session_01YVAyu4CyzQg26JxwnfKPSb | sonnet | started |
| checker | session_01YVAyu3RsrBhCTDQBz98gAM | sonnet | started |

## Needs Truong
- [ ] Create Supabase `clubmatch-test` (+ later `clubmatch-prod`), Google OAuth client, Brevo account, Turnstile keys
      (guide written in L4). Until then live checks wait.
- [ ] Open question 1 (do VAS students have school Google accounts?) decides auto-approve by email domain.

## Current state
- Plan + protocol written. Nothing coded.

## Session log (append only)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-10 | Opus | Plan L1–L4, protocol | size L, base W0 @ f1efe56 |
| 2026-12-10 | Sonnet (lead) | Added Status + Sessions table; creating coder/checker | - |
