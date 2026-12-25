# PM: a more premium web (PM1 + PM2), protocol

Truong, 2026-12-25: «find premium upgrade to make website look more premium. Apply design law from apple and stuff from your suggestion. Research then upgrade
design and spawn 2 sonnet session to apply». His earlier question: does the site look cheap? Finding: the home page has character; portals look unfinished.
Size: M each. Two coders in parallel, one item each. Rules: `_GIAO_THUC_GON.md`, `DESIGN.md` sections 7 and 8. CSS first, almost no copy, no backend, no new package.
Picture (left = today, right = prototype): `pm_anh/truoc_sau.png`. Prototype CSS: `pm_anh/ban_thu.css`. It is a sketch with `!important`: rebuild it properly, do not paste it.

## 1. Research, and what it means here
| Source | Rule | Here |
|---|---|---|
| Apple HIG [Color](https://developer.apple.com/design/human-interface-guidelines/color) | Reserve color «for elements that truly benefit from emphasis, such as status indicators or primary actions»; «Refrain from adding color to the background of multiple controls»; «Avoid using the same color to mean different things» | Pink is today page, second button AND selection. Page and second button become neutral; the wash means "selected" only |
| Apple HIG [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) | «Use style, not size»; prominent buttons «to one or two per view»; always a press state | Flat filled button without the 3px bottom edge; second button is a neutral fill without border; one filled button per view stays |
| Apple HIG [Layout](https://developer.apple.com/design/human-interface-guidelines/layout) | Align elements to make them easier to scan; group with negative space; order by importance | One trailing edge for states and links; space replaces lines between groups |
| Apple HIG [Typography](https://developer.apple.com/design/human-interface-guidelines/typography) | Weight, size and color carry hierarchy | Status words are text, not grey boxes |
| [radix-ui/colors](https://github.com/radix-ui/colors) (MIT), scale `sand` and [its 12 steps](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale) | Steps 1-2 page, 3-5 control fills, 6 separators, 7-8 control borders, 11-12 text | Our own warm neutral values in the same roles. No package is added |

Not used: Liquid Glass, blur, gradients, larger radius, shadows at rest. They break DESIGN.md (rule 6, section 4).

## 2. Light tokens (contrast computed; dark block does not change)
| Token | Now | New | OKLCH |
|---|---|---|---|
| `--c-surface` | #fff8f6 | #f8f7f5 | 0.9763 0.0029 84.6 |
| `--c-lowest` | #ffffff | same | |
| `--c-low` | #faf2ef | #f4f2f0 | 0.9621 0.0034 67.8 |
| `--c-container` | #f4ecea | #f1efec | 0.9528 0.0046 78.3 |
| `--c-high` | #efe6e4 | #eae7e3 | 0.9292 0.0063 75.4 |
| `--c-highest` | #e9e1de | #e2dfda | 0.9046 0.0075 80.7 |
| `--c-on-surface` | #1e1b1a | #1d1b19 | 0.2236 0.0049 67.6 |
| `--c-on-variant` | #4a4644 | #57534e | 0.4444 0.0096 73.6 |
| `--c-outline` | #7c7674 | #7d7873 | 0.5756 0.0097 67.6 |
| `--c-outline-variant` | #ccc5c3 | #dedad5 | 0.8901 0.0081 73.7 |
| `--c-tonal` | #f5ded6 | #ebe8e4 | 0.9322 0.0063 75.4 |
| `--c-on-tonal` | #53433e | #2b2825 | 0.2790 0.0070 67.5 |
| new `--c-selected` | (was tonal) | #f8ebe5 | 0.9487 0.0163 46.6; in dark: the present dark `--c-tonal` value |

`--selected` reads `--c-selected`. Lowest text contrast found: clay #a14d2f on `--c-high` 4.71. Control border on `--c-high` 3.55. Muted text 6.19 or more on every surface.

## 3. PM1: foundation and public site. Branch `claude/pm1-nen-tang-cao-cap`
Owns: `tokens.css`, `giu_cho.css`, `ui.css`, `globals.css` from the top through the page scaffolding (`.draft-banner`), the `.chip` rules, home / public / demo rules, `components/trang/*`,
`BangDongYCookie.tsx`, `che_do.ts`, `manifest.ts`, `global-error.tsx`, `public/offline.html`, `DESIGN.md`.
1. **Tokens** of section 2, plus every copy of the old hex values (grep `fff8f6`, `f5ded6`, case-insensitive).
2. **Buttons.** Filled: same size, weight 600, no darker edge, no 3px bottom. Second: `--tonal`, no visible border (transparent, so the box keeps its size). Google button keeps its white fill and border.
3. **Header.** VI / EN mark in `--surface-4` with `--text`, not black; tool borders use `--border`. Menu words centred in the room they reserve, so the gaps look even.
4. **Neutral chips become words**: no fill, no side padding; `chip-ok`, `chip-draw` and error chips keep theirs. Check that a row such as «Guitar  Tuyển chọn» still reads as two things.
5. **Trailing edge.** A cell that ends a row aligns its words to the end (`justify-items: end; text-align: end`): `.check-row > a` and any other public row like it. Link words must touch the edge in VI and EN.
6. **Cookie bar on phones.** Today 261 of 740 px at 360. Target: at most 200 px and the hero's filled button fully visible at 360 x 740. Change layout only: words are legal copy. «Từ chối» and «Chấp nhận»
   keep equal size and weight; nothing under 15 px; targets at least `--tap`. The prototype got 239 px with an ugly three-line button, so find a better arrangement. If 200 px is impossible without
   new words, ship the best one and write a shorter text under "Needs Truong".
7. **DESIGN.md**: section 2 (table, "GG2" paragraph becomes PM1 with Truong's words and the date), Buttons, Chips, the layering text.

## 4. PM2: signed-in pages. Branch `claude/pm2-trang-sau-dang-nhap`
Owns: portal rules in `globals.css` after the public and demo rules (except `.chip`), including `.thuat-si`, `.result-block`, `.notice*`, `.hai-cot`, `.table-wrap`, `.section` spacing inside portals;
components under `s/`, `t/`, `a/`, `parent/`. Does not touch the PM1 files. Uses tokens by name only, so PM1's colors arrive by themselves.
1. **Admin home, five steps** (`.thuat-si`). State words end at one trailing edge, not right after each title. The current step is not a large pink slab: neutral `--surface-1` at most, and the filled button
   is what stands out. Its table lines up with the step text.
2. **Result page** (`s/[org]/ket-qua`). Per-day results come through first by weight; inside a group lines go away and space does the work. «Có chỗ» and «chưa có chỗ» keep the same component,
   order and motion (L20). An unanswered offer, a deadline and a lost seat stay visible and unfolded.
3. **Term page** (`a/[org]/hoc-ky/[term]`). The empty hole left of the side column at 1280 px goes: the club list starts under the phase block. Notices in the side column have no border.
4. **Fewer lines everywhere in portals.** Keep a hairline between rows of one list; drop it where a heading plus `--s-lg` already separates groups. Never a double line. No double boxes
   (a bordered block inside the white sheet becomes a `--surface-2` fill or plain rows).
5. **Trailing edge** in side rows (`HangGap`, `HangLienKet`): states and arrows end at one edge; a state that wraps sits under the name in a tidy way.
6. Then look at every other scene from `scripts/soi` at 1280 and 360 and fix what breaks the same rules. Leave a page alone if it is already fine.

## 5. Limits (both)
- **Nothing moves between VI and EN** (NN2, Truong 2026-12-25) stays. Only place words inside the room they reserve. `kiem-dung-yen.mjs` must pass with no new exception.
- Rules 1 to 17 of DESIGN.md section 8 stay, radius at most 4px. Never edit `px24_luat_thiet_ke.test.ts`; never lower a contrast number.
- `gg2_nut_mau.test.ts` stores the old hex table and the old button edge. Truong asked for this change, so PM1 updates those expected values and the two button patterns, and nothing else in it. Say so in the PR.
  Any other test that has to change: only an expected value that states the old look, listed in the PR. Otherwise it is "Needs Truong".
- No form, link, warning, deadline or fact disappears. No copy changes. No U+00B7 character anywhere. Dark theme: check it, do not redesign it.

## 6. Order, checks, done
- Both start now from `claude/clever-rubin-7dekqw` (main plus these documents). PM1 merges first. PM2 then merges `origin/main` into its branch, takes the soi pictures again with the new colors, fixes, and merges.
- Checks: CLAUDE.md "Checks" for web; `scripts/soi` (build, render, `chup.mjs`) before and after; `kiem-dung-yen.mjs`, `kiem-phan-ung.mjs`. Run independent checks in parallel. DESIGN.md "Before you say a page is done".
- PR body: Before/After pictures (commit at most 3 small PNG in `docs/phien/pm_anh/`), "Defaults I chose", "Needs Truong". `CHANGELOG.md`, `TIEN_DO.md` line, branch handoff file.
- One checker subagent per item before merge (size M). Merge on green: Truong asked for the change to be applied, and his standing rule (2026-12-23) is to merge a PR once its CI is green.
