# Branch handoff: claude/pk1-passkey (lot 2: claude/pk1b-chan)

## Feature / goal
PK1: our own passkey step-up for school staff (item in `docs/ke_hoach/SO_DANG_KY_33_MUC.md`).
Protocol, design and tests: `docs/phien/PK1_GIAO_THUC.md`. Reply to Truong in Vietnamese. Repo is PUBLIC.
Planning session: `session_01YVAyu1mUWtyXB18NTvNPXo` (coordinates, reviews, merges; never merge yourself).

## Plan
- [x] Lot 1: tables, library, enrol/list/remove keys, recovery codes, step-up record (PR #215)
- [x] Lot 2: enforcement in `app.uid()`, switch in SQL, header forwarding, confirm page (PR #233, stacked)
- [ ] Lot 3: enrolment codes, reset by a colleague, school switch screen, emails, audit, guides, ASVS rows

## Current state (2026-12-27)
- #215 head `9171b2b`: main merged up to PR #245, mergeable, CI queued at last look (02:00Z). Lot 1 checker done, fixes in.
- #233 head `claude/pk1b-chan`: DOES NOT yet contain `9171b2b` (main AV1 batches). Database and web suites passed before that.
- Lot 2 checker (subagent) was waiting on a Bash permission prompt; no findings received yet.
- Neon test branch `thu-pk1-passkey` not created: branch limit reached. `br-bold-block-bia5dyiw` expires 11:30Z.
- Nothing of PK1 has run on main Neon.

## Next steps
1. Read notifications and CI of #215 and #233.
2. After the lot 2 checker: merge `claude/pk1-passkey` into `claude/pk1b-chan`, apply fixes, one push. In that merge:
   rename the confirm page's actions (they share names with `/passkeys` actions) and register every new server action in
   `web/tests/av1l_dau_vao.test.ts`; list new crypto files and switches in `docs/bao_mat/KHOA_VA_MAT_MA.md`.
3. After 11:30Z (a scheduled check is set for 11:39Z): create the Neon branch with an expiry of 7 days or less, check the
   branch id before every write, apply both migrations, try the Data API with made-up accounts (no real email): does the
   refusal arrive as `message: can_buoc_hai`, and does the header reach `app.uid()`?
4. Report to the planning session when the checker is done and CI is green. Then lot 3 on `claude/pk1c-...`.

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
- Lot 3 also: log passkey events with `ghiSuKien` (`web/src/lib/bao_mat/nhat_ky_bao_mat.ts`); email on recovery-code use.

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
