# Branch handoff: claude/c6-posthog

## Feature / goal
C6 (web) of Option C: PostHog for page analytics and error tracking, replacing Sentry in the architecture.
Branched from `claude/c5-tien-do-hoi-dinh-ky` (draft PR #60).

## Plan
- [x] Browser: `lib/phan_tich/cau_hinh.ts` (pure config + `before_send`), `components/PhanTich.tsx` in the `[locale]` layout.
- [x] Next server errors: `src/instrumentation.ts` `onRequestError` -> `lib/phan_tich/loi_may_chu.ts` (`server-only`, posthog-node).
- [x] Python engine function: `bao_loi()` in `web/api/engine/run.py`, stdlib `urllib`, re-raises.
- [x] Docs: KIEN_TRUC_WEB.md §8 (PostHog replaces Sentry), .env.example, CHANGELOG, TIEN_DO.

## Current state
- Off until both `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST` are set, so CI and preview builds send nothing.
- Not yet checked against a real PostHog project (no account yet; Truong creates it).

## Decisions and gotchas
- Students are minors: cookieless mode, memory persistence, no person profiles, no session replay, no autocapture,
  masked text and attributes, surveys/flags/heatmaps off. Only pageviews (`history_change`) and exceptions.
- `before_send` strips query strings and fragments (invite codes, sign-in codes), referrers, UTM tags, and error
  messages. Server and engine also drop the message and keep only error type + stack frames.
- Cookieless events are dropped unless "Cookieless server hash mode" is on in the PostHog project settings.
- One free project: test and production are split by the `environment` property (Vercel env).
- Browser exception autocapture loads PostHog's small exception script from its asset host; replay and surveys stay off.
- The engine reporter only runs on unexpected exceptions; business errors (`{ok:false}`) are not errors here.

## Next steps
1. Truong creates the PostHog account, turns on cookieless mode, sets the two env vars in Vercel.
2. C7 engine on Neon. 3. C8 remove Supabase.

## Files touched
- web/src/lib/phan_tich/cau_hinh.ts, web/src/lib/phan_tich/loi_may_chu.ts, web/src/components/PhanTich.tsx,
  web/src/instrumentation.ts (all new); web/src/app/[locale]/layout.tsx; web/api/engine/run.py
- web/package.json, web/package-lock.json, web/.env.example, docs/ke_hoach/web/KIEN_TRUC_WEB.md
- web/tests/phan_tich.test.ts, tests/test_c6_bao_loi.py (new), web/tests/auth/boundary.test.ts
- CHANGELOG.md, docs/ke_hoach/TIEN_DO.md, docs/ke_hoach/CLAUDE_CHI_TIET.md (test file count 479)

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-12 | Opus | C6 built and tested locally | rule 12 not applied (Truong: just code) |
