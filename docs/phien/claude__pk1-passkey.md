# Branch handoff: PK1 (lot 3: claude/pk1c-van-hanh)

## Feature / goal
PK1: our own passkey step-up for school staff (item in `docs/ke_hoach/SO_DANG_KY_33_MUC.md`).
Protocol, design and tests: `docs/phien/PK1_GIAO_THUC.md`. Reply to Truong in Vietnamese. Repo is PUBLIC.
Planning session: `session_01YVAyu1mUWtyXB18NTvNPXo` (coordinates, reviews, merges; never merge yourself).

## Plan
- [x] Lot 1: tables, library, enrol/list/remove keys, recovery codes, step-up record (PR #215)
- [x] Lot 2: enforcement in `app.uid()`, switch in SQL, header forwarding, confirm page (PR #233, stacked)
- [x] Lot 3 (PR open, waits for Truong): enrolment codes, reset by a colleague, school switch screen, emails, audit, guides, ASVS rows

## Current state (2026-12-27, about 05:00Z)
- #215 (lot 1) and #233 (lot 2) are in main. Lot 3 is on `claude/pk1c-van-hanh`, on top of `claude/av2c-dang-nhap-lai` (#254):
  merge #254 first. Nothing of PK1 has run on main Neon; `PASSKEY_BAT` is unset; no switch is on.

## Next steps
1. Truong approves the wording (tables in the PR bodies) and the three PK1 migrations.
2. Neon check (required before any switch): a test branch that expires within 24 hours, never production; does `x-cm-buoc-hai`
   reach `app.uid()` through the real Data API, and does the refusal arrive with `message: can_buoc_hai`? Delete no branch.
3. Follow `docs/huong_dan/PASSKEY_VAN_HANH.md`, in that order.

## Decisions and gotchas
- `app.uid()` raises `PT403` `can_buoc_hai` instead of returning null (accepted by the planning session).
- Platform-admin switch is `app_setting.pk_bat_pa` (a new global table would need a change to the BM2 guard test).
- With a key on the account, every change to keys or codes needs a confirmed session. Removing a key cancels the codes.
- Proof = HMAC of the whole session cookie (key derived from the cookie secret); `token_bam` only for ending sessions.
- `PASSKEY_BAT` gates enrolment pages only; enforcement and `/confirm` follow the database.
- `PASSKEY_BAT` stays off in production, and no school switched on, until lot 3 is merged (emails, enrolment codes).
- All PK1 migrations are approved by Truong together. `npm` packages pinned at simplewebauthn 13.x (Node 20).
- Server calls made with the service role for a user ask the database with the user's token first
  (`web/tests/pk1b_chan.test.ts` keeps the list of call sites).
- Lot 3 also: email on adding or removing a key and on recovery-code use; log resets with `ghiSuKien`.
- Project rules ask the user for every `psql` and `rm -rf`: use the pytest `pg` fixture, and `npm ci` rather than
  removing `node_modules`. New server actions must be listed in `web/tests/av1l_dau_vao.test.ts`, new crypto files and
  secret-like env names in `docs/bao_mat/KHOA_VA_MAT_MA.md`, `searchParams` typed as string or string[].

- Lot 3: an enrolment code only binds to the session that typed it; the key is what opens access. A school cannot reset a
  platform admin or someone who also works at another school with the step on (`pk_ngoai_truong`): operator only, by SQL.
- `passkey_truong.pham_vi`: `quan_tri` (admins only) then `can_bo` (all staff). Emails go out with the scheduled job.

## Needs Truong
- Approve the PK1 migrations and the new wording; confirm the official domain before staff add passkeys.
- Set `PASSKEY_BAT=1` on Vercel only after lot 3. Privacy page: mention stored passkey public keys or not.

## Files touched
- `web/neon/migrations/20261230100000_pk1_passkey.sql`, `20261230110000_pk1b_chan.sql`
- `web/src/lib/passkey/*`, `web/src/components/passkey/*`, `web/src/app/[locale]/{passkeys,confirm}/*`
- `web/src/lib/{db/rest,auth/guard,auth/session,ma_ca_nhan/xu_ly_phat,phan_bo/chay}.ts`, `web/src/proxy.ts`, `web/api/*`
- Tests: `tests/test_pk1_passkey.py`, `tests/test_pk1b_chan.py`, `web/tests/pk1*.ts`

## Local tools worth rebuilding
- Database tests: `pytest` with the `pg` fixture of `tests/test_w2_rls.py` (no direct `psql` commands).
- Browser check: `next build`/`start` with fake sign-in, Data API and Neon SQL served by a `--require` fetch shim over a
  local Postgres, and Chromium's virtual authenticator (CDP `WebAuthn.addVirtualAuthenticator`), at 360 and 1280 px.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-26 | Opus | Plan and protocol | no code |
| 2026-12-26 | Sonnet | Design check, lot 1 | nothing enforced |
| 2026-12-27 | Sonnet | Lot 2, review fixes, main merges, handoff | checker pending; Neon trial pending |
| 2026-12-27 | Sonnet | #215 merged; four review points on #233; new checker | Neon trial pending |
| 2026-12-27 | Sonnet | #233 merged; handoff to a successor session for lot 3 | Neon trial pending |
| 2026-12-27 | Opus | Lot 3 | Neon trial pending; wording and migrations wait for Truong |
