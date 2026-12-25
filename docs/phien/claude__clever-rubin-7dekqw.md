# Branch handoff: claude/clever-rubin-7dekqw

## Feature / goal
Planning branch for a more premium web (items PM1 to PM4). Truong, 2026-12-25: the site looks a little cheap; use Apple's design rules and GitHub sources; study five screen
patterns; add depth, above all to the buttons. This session plans and delegates; Sonnet sessions code.

## Plan
- [x] Review of the live site and the portal scenes
- [x] PM1 and PM2: research, tokens, protocol (`PM_GIAO_THUC.md`), two Sonnet sessions started
- [x] PM3 and PM4: research, prototypes, protocol (`PM34_GIAO_THUC.md`), one Sonnet session started
- [ ] PM1 (#186) and PM2 (#187) merged by their sessions
- [ ] PM3, then PM4, coded and merged by their session

## Current state
- Nothing of PM1 to PM4 was on `main` when this was written; #186 and #187 were open with CI queued (last looked at about 14:20 UTC, 2026-12-25).
- Sessions: PM1 `session_01YVAyu1NKVNfuP3yN82hPFM`, PM2 `session_01YVAyu3zSvQE7yUcRaaCxpQ`, PM3 + PM4 `session_01YVAyu3mMdTU5egbtRdZjdg`.
- This branch holds a first version of the PM3 code. `npm test` (1705), typecheck and lint passed on it. Not done: tests of its own, a soi scene with three groups, any look in a browser.
- This branch has no PR; its commits reach `main` through the PM1, PM2 and PM3 branches.

## Decisions and gotchas
- Nothing may move between VI and EN (Truong, 2026-12-25), so labels do not hug their words; words are aligned inside the room they reserve.
- Depth needs a darker canvas first: shadows on the near-white canvas were invisible in the first prototype.
- SmoothUI is used for ideas only: its components need the Motion library. No new package.
- The repository `VoltAgent/awesome-design-md` was not read: adding it was denied by the permission check. Do not fetch it another way.
- `create_session` was denied twice, and Truong approved each of those two calls himself; the third call (PM3 + PM4) went through.
- Merge on green follows Truong's standing rule of 2026-12-23.

## Needs Truong
- New dark colors: today the sheet is darker than the page and looks like a hole. Proposal: last row of `pm_anh/chieu_sau.png`. He said «Chưa làm» on 2026-12-24; asked again on 2026-12-25, no answer yet.
- Cookie bar text: PM1 proposes a shorter one only if the bar cannot reach 200 px on phones. It is legal copy.

## Next steps
1. Nothing to code here. Answer Truong; if he agrees to the dark colors, tell the PM3 + PM4 session.
2. If a Sonnet session stops, continue from its branch and its handoff file.

## Files touched
- `docs/phien/PM_GIAO_THUC.md`, `docs/phien/PM34_GIAO_THUC.md`: specs
- `docs/phien/pm_anh/`: pictures and prototype CSS / HTML
- `docs/ke_hoach/SO_DANG_KY_33_MUC.md`: PM1 to PM4
- `web/src/lib/thong_bao/nhom.ts`, notifications page, `SignInForm.tsx`, `MenuPopover.tsx`, `BatThongBaoDay.tsx`, `ui.css`, student and teacher pages with empty states, `messages/`: PM3 start

## Session log
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Opus | Review, research, two protocols, PM3 first version, three Sonnet sessions started | Waiting on those sessions |
