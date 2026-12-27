# Branch handoff: claude/pk1-passkey (lot 2: claude/pk1b-chan)

## Feature / goal
PK1: our own passkey step-up for school staff (item in `docs/ke_hoach/SO_DANG_KY_33_MUC.md`).
Protocol, design and tests: `docs/phien/PK1_GIAO_THUC.md`. Reply to Truong in Vietnamese. Repo is PUBLIC.
Planning session: `session_01YVAyu1mUWtyXB18NTvNPXo` (coordinates, reviews, merges; never merge yourself).

## Plan
- [x] Lot 1: tables, library, enrol/list/remove keys, recovery codes, step-up record (PR #215)
- [x] Lot 2: enforcement in `app.uid()`, switch in SQL, header forwarding, confirm page (PR #233, stacked)
- [ ] Lot 3: enrolment codes, reset by a colleague, school switch screen, emails, audit, guides, ASVS rows

## Current state (2026-12-27, about 02:30Z)
- #215 (lot 1) is merged into main. This session no longer gets its events.
- #233 (lot 2) now targets `main`, head `claude/pk1b-chan` `d303333` plus this handoff. Main merged after #215.
- The four review points are in: cost table in the PR, `ve` accepted only as one string, retry on `/confirm`, a
  required Neon check before any switch. Passkey events are logged with `ghiSuKien`.
- Tests: web 2019 and `kiem_nhanh.py` passed on `d303333`; database suite 2812 passed just before the last main merge.
- Lot 2 checker reported: no first-factor bypass; two lock-out defects and the confirm loop risk fixed (sign-in page,
  `chanChuaDongY` sends held sessions to `/confirm`, `/confirm` probes with the user token). Web 2021 passed.
  Not changed: sign-out keeps the proof when `PASSKEY_BAT` is off (the proof is useless once the cookie is gone);
  `/parent`, `/notifications`, `/register-school` do not redirect by themselves (the header link leads to `/confirm`).
- Neon test branch `thu-pk1-passkey` not created (branch limit). `br-bold-block-bia5dyiw` expires 11:30Z.
- Nothing of PK1 has run on main Neon.

## Next steps
1. Read notifications; check CI of #233.
2. When CI is green, tell the planning session; it merges.
3. After 11:30Z (scheduled check at 11:39Z): create the Neon branch with an expiry of 7 days or less, check the branch id
   before every write, apply both migrations, try the Data API with made-up accounts and no real email: does the
   `x-cm-buoc-hai` header reach `app.uid()`, and does the refusal arrive as `message: can_buoc_hai`? Write the result in
   the PR or tell the planning session.
4. Lot 3 on `claude/pk1c-...` from main once #233 is merged (or stacked on `claude/pk1b-chan`).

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

## Needs Truong
- Approve the PK1 migrations and the new wording; confirm the official domain before staff add passkeys.
- Set `PASSKEY_BAT=1` on Vercel only after lot 3. Privacy page: mention stored passkey public keys or not.

## Files touched
- `web/neon/migrations/20261230100000_pk1_passkey.sql`, `20261230110000_pk1b_chan.sql`
- `web/src/lib/passkey/*`, `web/src/components/passkey/*`, `web/src/app/[locale]/{passkeys,confirm}/*`
- `web/src/lib/{db/rest,auth/guard,auth/session,ma_ca_nhan/xu_ly_phat,phan_bo/chay}.ts`, `web/src/proxy.ts`, `web/api/*`
- Tests: `tests/test_pk1_passkey.py`, `tests/test_pk1b_chan.py`, `web/tests/pk1*.ts`

## Local tools (scratchpad, may be gone)
- Worktree of lot 2: `/home/user/pk1b` (its `web/node_modules` is a hard-linked copy).
- Python venv and browser harness (fake sign-in and data services over local Postgres) under the session scratchpad.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-26 | Opus | Plan and protocol | no code |
| 2026-12-26 | Sonnet | Design check, lot 1 | nothing enforced |
| 2026-12-27 | Sonnet | Lot 2, review fixes, main merges, handoff | checker pending; Neon trial pending |
| 2026-12-27 | Sonnet | #215 merged; four review points on #233; new checker | Neon trial pending |
