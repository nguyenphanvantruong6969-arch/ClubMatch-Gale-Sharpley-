# Branch handoff: claude/nn1-mot-trang-hai-ngon-ngu

## Feature / goal
NN1 (M): Truong, 2026-12-25: switching EN / VI felt like two different websites. Now it is one page whose words change in place.

## Current state
- Cause: `[locale]` was a route segment, so React unmounted the whole tree on every switch.
- Fix: `src/proxy.ts` rewrites both languages to one internal tree `/web/...`; the language travels in the next-intl request header.
  Pages read it with `getLocale()` / `useLocale()`. `params.locale` is always `web`.
- Client rule (`components/GiuNgonNgu.tsx`): if the language of the address differs from the words on screen, call `router.refresh()`.
  `LocaleSwitch` only writes the cookie and replaces the address.
- Tests: `web/tests/nn1_mot_trang.test.ts`; real browser: `web/scripts/kiem-doi-ngon-ngu.mjs` (web.yml).

## Decisions and gotchas
- Never prefetch the other language with `next/link`: both share one tree, so its segments would land in the current one.
- Never use translated text or an address as a React `key`.
- `cm_ngon_ngu` is written only on a press. The proxy redirects a page opened from outside to the chosen language; same-origin navigations,
  POST, router data and visitors without the cookie (search engines) are left alone.
- `replaceState`, not `pushState`: a language switch is not a step in history. On Back, a capture listener converts the old address
  before Next reads it.
- The URL prefix scheme, canonical, hreflang and sitemap did not change.

## Needs Truong
- Approve the one new cookie line in the privacy page (vi and en). Merge.

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Opus | Built, unit tests, real-browser check in CI | |
