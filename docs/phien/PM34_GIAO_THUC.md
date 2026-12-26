# PM3 + PM4: five screen patterns, then depth. Protocol for ONE Sonnet session

Truong, 2026-12-25: «Study these and improve our web. Deep study» (five pictures: onboarding, authentication, settings, empty state, notification layouts), then
«the website missing depth, add depth to make the website better [...] research first and plan changes and deliver it to sonnet», with two links.
Size: M each. Two PRs, in this order. Rules: `_GIAO_THUC_GON.md`, `DESIGN.md` sections 7 and 8, and section 5 of `PM_GIAO_THUC.md` (limits), except where this file says otherwise.

## 1. Research
| Source | Useful rule | Here |
|---|---|---|
| [emilkowalski/skills, apple-design](https://github.com/emilkowalski/skills/tree/main/skills/apple-design) (MIT), section 12 | «Bigger surfaces should read as thicker»; «Scroll edge effects, not hard dividers»; «Dim to focus» | Three shadow levels by size; header edge appears on scroll; scrim behind dialogs |
| same, sections 1, 7, 14 | React on press; open from the trigger; reduced motion, reduced transparency, more contrast | Menu and dialog origin; three media queries |
| [smoothui.dev](https://smoothui.dev) (repo educlopez/smoothui, MIT) | 200 to 300 ms, transform and opacity only, press 0.98, honor reduced motion. Its pages show no shadow values | Ideas only |

**Not taken:** SmoothUI components themselves (they need the Motion library, and its depth pieces such as tilt cards, glass cards and orbs are decoration that DESIGN.md bans); strong glass; springs without a gesture.
No new package. No code is copied.

## 2. PM3: the five patterns. Branch `claude/pm3-nam-mau-man-hinh`
Can start now; does not depend on PM1 or PM2. A first version is already in the branch you start from (commit "PM3 (start)"). It is unfinished work: review it, do not trust it.
Its last full run of `npm test` passed, but the notifications page was re-indented after that, and nothing was looked at in a browser.

| Pattern | Finding | Change |
|---|---|---|
| Onboarding: one idea per screen | Already met: five steps, one filled button | None. Do not add a tour (rule 14) |
| Authentication: few fields, clear states | After «Gửi mã» the Google button still competes, a mistyped email cannot be changed, and an error wipes the typed email | `SignInForm.tsx`: while waiting for the code only the code step shows; «Đổi email hoặc gửi lại mã» goes back with the email kept and focused |
| Settings: group, clear labels, not hidden | «Thông báo trên máy này» sits under up to 50 notifications; theme is a bare icon in the phone menu | The row moves above the list and holds its place from the first paint; menu rows «Giao diện» and «Ngôn ngữ» with the control at the trailing edge |
| Empty state: say what it is for, how to fill it, light | One long bold paragraph in a dashed box, or one grey line | `EmptyState` without a box: short title, one sentence, action if there is one. Used on notifications, student home, both challenge pages, teacher home |
| Notifications: priority obvious, short | An offer that expires in 48 hours looks like any other row; school name on every row | `lib/thong_bao/nhom.ts`: Quan trọng, Hôm nay, Trước đó. First sentence strong, the rest normal. School name only when there are several schools |

Must hold: "Quan trọng" is unread only and ends with the notice's own time limit (6 h, 48 h); days are Vietnam days; every notice appears exactly once; a term name with a full stop does not break the sentence split.
To do: a test file for the above (jsdom for the sign-in steps, with the server actions mocked), a `scripts/soi` scene with all three groups, pictures at 360 and 1280 in VI and EN, `kiem-dung-yen.mjs`,
`kiem-phan-ung.mjs`, `kiem-trang-cong.mjs`. The new Vietnamese and English sentences are listed in the PR for Truong to read.

## 3. PM4: depth. Branch `claude/pm4-chieu-sau`, from `main` AFTER PM1 (#186) and PM2 (#187) are merged
Picture (left: PM1 + PM2, right: prototype): `pm_anh/chieu_sau.png`. Sketch: `pm_anh/ban_thu_chieu_sau.css` (rebuild it with tokens and without `!important`).
Finding from two tries: shadows alone were invisible, because page and sheet were almost the same white. Depth needs a darker canvas first, then the shadow.

**Light tokens.** `--c-surface` #f2f0ed (0.9558 0.0045 78.3), `--c-low` #f6f4f2 (0.9681 0.0034 67.8). Contrast on the canvas: clay 5.10, muted 6.71, control border 3.84. Copies of the canvas color: `che_do.ts`,
`manifest.ts`, `global-error.tsx`, `offline.html`. All shadows are tokens, in ink #1d1b19:
| Level | For | Value |
|---|---|---|
| `--e1` | the white sheet, benefit boxes, club tiles, ranking rows | `0 0 0 1px /.05, 0 1px 2px /.06, 0 6px 20px /.06` |
| `--e2` | the one large panel of the home page, demo panels, a tile or box under the mouse | `0 0 0 1px /.05, 0 2px 6px /.07, 0 14px 36px /.10` |
| `--e3` | menu, dialog, toast, cookie bar, bottom action bar, a row being dragged | `0 0 0 1px /.06, 0 6px 16px /.10, 0 24px 64px /.18` |

1. **Surfaces.** Home boxes become white on the darker canvas, without borders. An object that has a level has no border (the 1px ring is part of the shadow), so its size must not change.
   `--shadow-lift` and `--shadow-sheet` are replaced by the levels (keep `--shadow-lift` as a name if a test reads it).
2. **Watch these.** The empty seats of the 20 columns were white on grey: on a white panel they vanish, so give the columns `--surface-2`. A notice that lies on the canvas has the canvas color: make it white with `--e1`.
   A block inside a sheet stays a flat `--surface-2` fill: never a shadow inside a shadow, except the demo panels.
3. **Buttons, the most important part of PM4.** Truong, 2026-12-25: «the button lack depth and look lifeless». Picture `pm_anh/nut_chieu_sau.png`, exact values `pm_anh/ban_thu_nut.html` (classes `n p` and `n s`,
   states `h` = hover, `a` = pressed). Both kinds get depth, in three states, all from tokens (`--nut-*`):
   - Filled, rest: light top edge, darker bottom line, faint sheen, small shadow, soft shadow in its own clay. Hover: 1px up, a little lighter (#aa5334, white text 5.26:1), larger shadow. Pressed: 1px down, scale 0.98,
     darker (#8f4328, 7.0:1), the outer shadow goes and an inner shadow appears.
   - Second, rest: white, 1px ring, small shadow. It is a raised object, no longer a grey patch. Hover and pressed follow the same logic. On a white sheet the ring and shadow must still show it as a button.
   - Same motion for both: in 0 ms, out 150 ms, `transform` only, so nothing beside it moves. Buttons on the home page keep their spring. Reduced motion: color and shadow change, no movement.
   - The press overlay of `bam.css` uses `background-image`: set `background-color` only, and make the sheen with inset shadow, never with a gradient. `kiem-phan-ung.mjs` must still pass.
   - Off (`disabled`, `aria-disabled`): flat, grey pair, no shadow, so "off" and "on" differ by depth too. Busy: rest look. Selected (`aria-pressed`): its clay ring stays visible.
   - The theme button, menu button, VI / EN switch and the ranking arrows use the second style in a small version. Text links stay text. One filled button per view stays.
   - Dark: shadows and light edge only; fills stay as they are (see 8).
4. **Header.** Canvas color at 94 % with `backdrop-filter: blur(16px)`. 94 % is the least that keeps clay text at 4.5:1 with black behind it (4.54); do not go lower. At the top of the page it has no edge; once content
   scrolls under it, an edge and soft shadow fade in (CSS scroll timeline; without support the edge is always there). `prefers-reduced-transparency` or `prefers-contrast: more`: solid with a border.
   `backdrop-filter` makes the header the frame for `position: fixed` children: check the phone menu.
5. **Dialog and menu.** Dialog: scrim, opens from 0.97 scale and opacity in 200 ms. Menu opens from its button (`transform-origin` at the top right), 180 ms. Closing is shorter. Reduced motion: opacity only.
6. **List rows** do not lift under the mouse (`.notice-item:hover` today): a row changes its fill, an object lifts. **Done in SP2 lot A** (2026-12-26): the hover shadow is gone.
7. **Art stays flat** (`LogoLon`, `KhoiHinh`): Truong chose it and tests hold it. Radius stays at most 4px.
8. **Dark.** Today the sheet is darker than the page, so it reads as a hole, and a shadow cannot fix that. Truong said «Chưa làm» about new dark colors on 2026-12-24. Ship dark with the 1px light ring only.
   The fix shown in the picture (`--c-lowest` #221f1e, `--c-low` #2a2625, `--c-container` #2d2928, `--c-high` #383433, `--c-highest` #433e3c, light top edge) goes under "Needs Truong" with the picture, unless he has agreed by then.
9. **DESIGN.md.** Section 4 is rewritten: his words, the three levels, «an object at rest may have a level; text, rows and blocks inside a sheet may not». Rule 11 loses «No shadow» and keeps one sheet and no nested cards.
   Section 2 and the front matter get the new canvas. Print has no shadow.

Tests: `gg2_nut_mau.test.ts` gets the new canvas values and the look of the two buttons (he asked for it) and nothing else; its contrast limits stay and must pass. New test: every `box-shadow` in `src` uses a token or an inset ring; no level inside `.notice-item`, `.list-row`,
`.result-block`; header alpha at least 0.94. `px24_luat_thiet_ke.test.ts`, `px19`, `px21`, `px9` are not edited. Measure scrolling on the home page with the processor slowed 4 times: no long task from the header.

## 4. Order and done
PM3 now, its PR, then PM4 when #186 and #187 are in `main`. If they are not merged when PM3 is finished, subscribe to them, end the turn and wait. Nobody else edits these files meanwhile.
Each PR: pictures before and after (at most 3), «Defaults I chose», «Needs Truong», `CHANGELOG.md`, `TIEN_DO.md`, branch handoff, one checker subagent, `subscribe_pr_activity`. Run independent checks at the same time.
Merge on green (Truong's standing rule, 2026-12-23).
