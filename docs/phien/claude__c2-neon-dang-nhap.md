# Branch handoff: claude/c2-neon-dang-nhap

## Feature / goal
C2 (web) of Option C: sign-in with Neon Auth (managed Better Auth) instead of Supabase Auth. Email 6-digit code and
Google, Turnstile still checked first. Branched from `claude/c1-neon-xac-thuc` (draft PR #56).

## Plan
- [x] `@neon/auth` 0.8.2 installed (Truong said "just code", 12 Dec).
- [x] `lib/auth/neon.ts` (instance, env check), `neon-api.ts` (adapter), flows ported, same error codes.
- [x] Google return route `/api/auth/callback` swaps Neon's verifier for the session cookie.
- [x] Session = Neon Auth JWT from `/token`; `currentUser`, `layPhien` use it; proxy refreshes the session.
- [x] `Rest` reads `NEON_DATA_API_URL` first (no apikey), Supabase as fallback until C8.
- [ ] Truong: Vercel keys `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `NEON_DATA_API_URL`.
- [ ] Neon Auth settings: trusted domain for the site, Google OAuth client (his credentials), Brevo SMTP later.

## Current state
- vitest 408 passed, lint, typecheck, `next build` clean, `npm ci` clean with the new lockfile.
- Not tried end to end against real Neon Auth yet (needs the keys above and the Data API on the main branch).

## Decisions and gotchas
- The package's `/api/auth/[...path]` handler is NOT mounted: it would let the browser call
  `email-otp/send-verification-otp` directly and skip Turnstile. Everything goes through server actions.
- Server API calls write cookies through `next/headers`; that throws in Server Components. So pages never call
  Neon Auth methods: `lib/auth/token.ts` fetches `/token` itself and ignores Set-Cookie; the proxy refreshes.
- Google: Neon redirects to `callbackURL` with `neon_auth_session_verifier` + a challenge cookie. Only the package
  middleware does the swap, so the callback route runs `auth.middleware({loginUrl: sentinel})`, then
  `auth.getSession()` (allowed to set cookies in a route handler). `/api/auth/*` is a default skip route of that
  middleware, so "allow" there does not mean signed in; hence the explicit getSession.
- Proxy refresh uses the same middleware with a sentinel login URL and keeps only its Set-Cookie, never its redirect;
  `localePrefix: "as-needed"` makes `publicRoutes` unusable for "all pages".
- `@neon/auth` server types lack the email OTP plugin; `neon-api.ts` declares the three calls (runtime has them).
- `lib/auth/neon.ts` is not `server-only` because the proxy imports it; boundary test keeps it out of client code.
- Vitest cannot load `@neon/auth/next/server` (ESM `next/headers` import); tests mock it.

## Next steps
1. Truong reviews the draft PR. 2. Keys + Neon Auth settings. 3. C3: data calls to Neon's Data API.

## Files touched
- web/src/lib/auth/{neon,neon-api,token,proxy}.ts (new), flows.ts, session.ts, phien.ts
- web/src/app/[locale]/sign-in/actions.ts, web/src/app/[locale]/sign-out/actions.ts, web/src/app/api/auth/callback/route.ts
- web/src/proxy.ts, web/src/lib/supabase/rest.ts, web/src/lib/supabase/{server,proxy}.ts (deleted), web/.env.example
- web/tests/auth/neon.test.ts (new), flows.test.ts, sign-out.test.ts, boundary.test.ts, web/tests/rest.test.ts
- web/package.json, web/package-lock.json, CHANGELOG.md, docs/ke_hoach/TIEN_DO.md

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-12 | Opus | C2 built and tested locally | Truong asked for no more questions; rule 12 not applied |
