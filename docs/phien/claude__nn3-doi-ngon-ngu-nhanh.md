# Branch handoff: claude/nn3-doi-ngon-ngu-nhanh

## Feature / goal
NN3 (S): Truong, 2026-12-25: the new words after a VI / EN press must show sooner; the transition itself is fine. Follows NN2 (#178).

## Current state
- Measured first on the live site (`web/scripts/do-cho-ngon-ngu.mjs`, real Chromium): 537 ms from the press to the first new word (median of 15 presses, 5 pages).
  About half is the server's first byte, the rest is the download, the render and the 90 ms dissolve. The second press is no faster than the first.
- NN2 already put the other language's words in every text cell to reserve room. The press now sets `<html data-xem="en|vi">` and `giu_cho.css` shows them.
  `router.refresh()` still brings the real page; it lands after the fade and changes nothing the eye can see.
- `web/scripts/kiem-dung-yen.mjs` also checks, on all pages, that the words shown at the press equal the words of the other language's page.

## Decisions and gotchas
- The attribute is named by the language it holds (`data-en`, `data-vi`), so cells that already changed and cells that have not can be on the page together.
- `data-xem` always follows the language of the address and is never removed: a cell only reacts when it carries that language as its other version.
- Not done: prefetching the other language (`router.prefetch`). Both languages share one route tree, so a prefetched copy could mix with the page being read, and
  every page view would cost a second server render. Next's Cache Components do not fit either: every page is rendered per request for the CSP nonce.
- Until the server answers, `aria-label`, placeholders and `<select>` options are still in the old language. Links and forms are redirected in `GiuNgonNgu.tsx`.

## Needs Truong
- The merge.

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Opus | Measured on the live site, built, checks in CI | |
