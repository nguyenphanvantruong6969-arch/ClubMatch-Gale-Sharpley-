# Branch handoff: claude/nf3-day-push

> Purpose: a fresh session reads CLAUDE.md, then THIS file, and can continue without the old chat.
> Language: English. Cap: 150 lines. Rewrite "Current state"; only APPEND to "Session log".

## Feature / goal
NF3 (wave 1 of the "new-features" research, Truong approved 2026-12-21): Web Push for every in-app notification, so a
48-hour seat offer or a club notice reaches the student's phone. Email stays capped for login codes.
Stacked on claude/nf2-thong-bao-clb (PR #136) and merges claude/bs5-mat-mang (PR #104, service worker).

## Plan
- [x] Migration `20261221120000_nf3_day_push.sql`, SQL tests (+ CI `rls` list)
- [x] Sender in the hourly cron route (`web-push` package), SW push + click handlers, on/off button on the notifications page
- [ ] Truong: VAPID keys on Vercel (`npx web-push generate-vapid-keys`), migration on Neon main, merge order #104 -> #134 -> #136 -> this

## Decisions / defaults
- Push body = the bell sentence in Vietnamese (default locale); no names or reasons; click opens /thong-bao.
- Only notifications from the last 24 hours are pushed; users without a device are not marked, so turning on later still delivers.
- Max 10 devices per user; 404/410 deletes the device.
- The component does not register the SW (BS5 guard test): it uses the registration made by DangKyOffline (production only).

## Session log
- 2026-12-21: branch from NF2, merged origin/claude/bs5-mat-mang (CHANGELOG/TIEN_DO conflicts resolved by keeping both), item built.
- 2026-12-21: checker FAIL (push could block email in cron; shared-device privacy) -> push after email in own try + 5 s timeout + endpoint host allow-list; sign-out removes device; rebind on page open; key-bound rebinding; SW URL check via URL; click focuses/open new tab; 403 = dead; {lan} from payload. Push text stays Vietnamese (no stored locale).
