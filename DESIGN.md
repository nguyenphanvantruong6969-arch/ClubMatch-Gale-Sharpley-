---
name: ClubMatch web (RB-DA)
description: Fair, explainable club allocation for schools; the web sibling of the rbda-kiosk.
colors:
  canvas: "oklch(0.9840 0.0080 36.6)"               # #fff8f6 page background
  sheet: "oklch(1.0000 0.0000 0.0)"                 # #ffffff the one sheet per page, inputs
  container-low: "oklch(0.9665 0.0095 41.9)"        # #faf2ef hover, quiet layer
  container: "oklch(0.9488 0.0091 34.3)"            # #f4ecea side panels, table heads, quiet notices
  container-high: "oklch(0.9315 0.0102 32.5)"       # #efe6e4 dialogs
  container-highest: "oklch(0.9152 0.0097 41.9)"    # #e9e1de strongest neutral
  on-surface: "oklch(0.2252 0.0051 39.4)"           # #1e1b1a body text
  on-surface-variant: "oklch(0.3974 0.0064 48.6)"   # #4a4644 muted text
  outline: "oklch(0.5706 0.0080 39.4)"              # #7c7674 control borders 3:1
  outline-variant: "oklch(0.8285 0.0083 36.5)"      # #ccc5c3 dividers
  tonal: "oklch(0.9171 0.0277 40.2)"                # #f5ded6 secondary-container: selected, second button
  on-tonal: "oklch(0.3981 0.0237 38.1)"             # #53433e text on tonal
  kiln-clay: "oklch(0.640 0.115 42)"         # #c67352 logo, brand fills, large graphics only
  kiln-clay-deep: "oklch(0.520 0.120 40)"    # #a14d2f primary action, links, text-on-paper clay 5.4:1
  ledger-moss: "oklch(0.500 0.070 155)"      # #416f52 placed / success 5.3:1
  moss-wash: "oklch(0.940 0.025 155)"        # #dff0e4
  lottery-gold: "oklch(0.500 0.090 75)"      # #815b1f lottery numbers, waitlist 5.6:1
  gold-wash: "oklch(0.930 0.050 85)"         # #f7e6c3
  brick-rust: "oklch(0.500 0.130 28)"        # #a04037 errors only 5.9:1
  rust-wash: "oklch(0.940 0.030 28)"         # #ffe4e0
  focus-indigo: "oklch(0.400 0.130 262)"     # #1d438c focus ring 8.7:1 on paper
typography:
  display:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 1.6rem + 3.6vw, 4.5rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  title:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.01em"
  figure:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.2
    fontFeature: "'tnum' 1, 'lnum' 1"
rounded:
  sm: "2px"
  md: "4px"
  pill: "999px"
spacing:
  2xs: "0.25rem"
  xs: "0.5rem"
  sm: "0.75rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2.5rem"
  2xl: "4rem"
components:
  button-primary:
    backgroundColor: "{colors.kiln-clay-deep}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.md}"
    padding: "0.75rem 1.75rem"
    height: "52px"
  button-primary-hover:
    backgroundColor: "oklch(0.470 0.115 40)"
  button-secondary:
    backgroundColor: "{colors.tonal}"
    textColor: "{colors.on-tonal}"
    rounded: "{rounded.md}"
    padding: "0.75rem 1.25rem"
    height: "48px"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.sm}"
    padding: "0.75rem"
    height: "48px"
  chip-placed:
    backgroundColor: "{colors.moss-wash}"
    textColor: "{colors.ledger-moss}"
    rounded: "{rounded.sm}"
    padding: "0.25rem 0.625rem"
  lottery-stub:
    backgroundColor: "{colors.gold-wash}"
    textColor: "{colors.lottery-gold}"
    typography: "{typography.figure}"
    rounded: "{rounded.sm}"
    padding: "0.375rem 0.75rem"
---

# Design System: ClubMatch web

## 1. Overview: The Open Ledger

**Creative North Star: "The Open Ledger".** A school club allocation done the way a fair public draw should be:
on plain paper, in clear ink, with every entry and every reason written where anyone can read it. The system
continues the kiosk's identity (terracotta circle logo with radiating proposal lines, Be Vietnam Pro, paper and
ink) and refines it for phones and the open web.

Physical scene that sets the theme: *a grade-10 student on a mid-range Android phone in a bright corridor during
the five-minute break, ranking clubs before the bell; a vice-principal on a laptop in a sunlit office reading why
each student got their club.* Both are bright rooms and short attention: **light theme, warm-neutral layered white, high contrast.**
No dark mode at launch (the kiosk has none either); tokens are named semantically so one can be added later.

Two registers share the tokens:
- **Portals (default, product register):** Restrained color. Neutrals carry 90 % of the surface; kiln clay
  only for the primary action and current selection. Fixed rem type scale (ratio ~1.25). Motion 150–250 ms,
  state only.
- **Public site (brand register; PX9, Truong 2026-12-22, replaces the clay hero band and UI10 decorative motion):**
  neutral ground, black ink, clay on the logo and the primary action only. The home page speaks to the school first
  (PX11): the headline names the pain it removes in one short line (no first-come rush; chosen by Truong), **Đăng nhập** is the primary button, the demo the secondary
  one. **Benefits come first, the demos last (PX14, Truong 2026-12-22):** hero (a section of its own that fills the first screen, Display type, hairline below), benefit boxes, ways in, school sign-up,
  then the three **Small Demos** (PX12). No "sample data" lines on the page (PX22, Truong 2026-12-23); the whole-school demo, the only one with figures, introduces itself as a simulated school.
  **Opened logo (PX17, chosen by Truong 2026-12-23):** the hero's right side holds the logo enlarged: a clay disc, the choice list in the middle, lines to ten named clubs, one chosen in ink; behind it one small Clay Wash circle and one ink square. Flat primitives only: no shadow, no gradient. Its text stays at Label / Body size and never scales with the picture.
  **Touch feedback (PX19, asked for by Truong 2026-12-23):** each small benefit box holds one flat primitive (circle, square,
  half circle, triangle, diamond) in its corner, behind the text, in Clay Wash. A mouse over the box zooms it slightly
  (1.015) and the primitive more; a press sinks the box (0.98) and it springs back (420 ms, about 8 % overshoot) while the primitive
  grows and turns OK Wash, the Placed chip pops and the 20 columns bounce in a wave. `scale` only, so nothing beside it moves.
  Nothing plays by itself. Reduced motion keeps the colour change only.
  **Opening and scroll motion (PX20, asked for by Truong 2026-12-23; replaces the still logo of PX17 and the scroll-reveal ban of PX9):**
  the opened logo plays once on load, under 2 s: the disc grows, lines draw from the list to each club, names pop in turn, the chosen
  club beats once. Title, lede and buttons never wait. While scrolling, each section rises 1.5rem and goes from 35 % to full opacity over
  the first 30 % of a screen. Driven by CSS scroll timelines; without support, or with reduced motion, everything is simply there.
  **More primitives (PX21, asked for by Truong 2026-12-23):** six flat shapes sit behind the opened logo (square, circle, ring, half circle,
  small square, three dots); they pop in, sway for under 5 s and rest, follow the mouse at different depths and spread on scroll. Between the benefit boxes and
  the ways in runs one **tile band**: twelve square tiles (six per row on phones), eight shapes, clay / ink / wash only; tiles turn into place on scroll and
  turn 90° when hovered or touched. The 20 columns grow from the bottom on scroll. One band per page; decorative, hidden from screen readers. No endless loop.
  **Large screens (PX22):** the root font size is 112.5 % from 1360 px, 125 % from 1840 px and 150 % from 2400 px; everything is in rem, so proportions stay.
  Copy test for every public line: can the reader picture it, can it be proven true or false, could another product
  not say it. No invented numbers, quotes or customers. No label above a
  heading, no decorative motion (shimmer, spotlight, tilt, magnetic, trail, glow). What moves: the algorithm simulation, because it
  shows the product, the touch feedback (PX19) and the opening and scroll motion (PX20) below. Never delay the LCP text (no opacity 0 start).

Layout: phone first at 360 px. Portals use a single column up to 640 px, then a top bar plus content column
(max 72rem) with a side column on the canvas from 1024 px. Spacing varies for rhythm: tight inside a
group (`xs`–`sm`), generous between groups (`xl`–`2xl`). Breakpoints are structural (column count, side panel),
never fluid body type. Use container queries for components that live in both a phone column and a desktop panel
(club tile, result block).

Anti-references (from PRODUCT.md): SaaS template, old government / school portal, kids' app, Google Forms.

## 2. Colors: Google's layered white

OKLCH is canonical (frontmatter); hex comments are for tools that need sRGB. **GG2, Truong 2026-12-24:** «màu trắng hiện tại nhìn hơi sterile,
research cách google sử dụng màu trắng và áp dụng y đúc». This replaces the pure grey of PX9. Source: Material 3 color roles (m3.material.io/styles/color/roles,
tokens of @material/web 2.5.0); values computed with material-color-utilities 0.4.0, SchemeNeutral, seed = logo clay #c67352.

| Role (tier 2) | Light | Dark | Use |
|---|---|---|---|
| `--surface` | #fff8f6 | #161312 | page background (canvas): never pure white |
| `--surface-raised` | #ffffff | #100e0d | the one main sheet, inputs |
| `--surface-1` | #faf2ef | #1e1b1a | hover, faint layer |
| `--surface-2` | #f4ecea | #221f1e | side panels, table heads, quiet notices |
| `--surface-3` | #efe6e4 | #2d2928 | dialogs |
| `--surface-4` | #e9e1de | #383433 | strongest neutral |
| `--text` | #1e1b1a | #e9e1de | body |
| `--text-2`, `--text-3` | #4a4644 | #ccc5c3 | muted text (nothing lighter is used for text) |
| `--border` | #ccc5c3 | #4a4644 | dividers |
| `--border-control` | #7c7674 | #968f8d | borders that identify a control (3:1) |
| `--tonal` / `--on-tonal` | #f5ded6 / #53433e | #53433e / #f5ded6 | second button, selected row |

**Layering.** Depth comes from tones, not shadows. From 64rem a portal page has exactly one white sheet: the main column (`.cot-chinh`), or the whole page body
when there is no side column. No shadow, no heavy border; the side column lies on the canvas. Phones have no sheet padding. Never nested cards. Print stays white paper.

Older names used further down: Paper Shade = `--surface-2`, Paper Raised = `--surface-raised`, Ink Soft and Ink Quiet = `--text-2`, Clay Wash = `--tonal`,
Hairline = `--border` (`--border-control` on controls).

### Accents (unchanged)
- **Kiln Clay** (#c67352): logo and large graphics only, never body text.
- **Kiln Clay Deep** (#a14d2f): the one filled button, links, text actions, active tab underline.
- **Ledger Moss** (#416f52) + **Moss Wash**: placed, saved, success; always with a word.
- **Lottery Gold** (#815b1f) + **Gold Wash**: the lottery number and waitlist position, nothing else.
- **Brick Rust** (#a04037) + **Rust Wash**: errors and destructive actions only.
- **Focus Indigo** (#1d438c): focus ring.

### Named Rules
- **Gold Is the Draw.** Lottery numbers, and only lottery numbers, are gold. A reason that came from scores or
  priority is ink; a reason that came from the lottery shows the gold stub.
- **Red Means Wrong.** Rust appears only for an actual error or a destructive action. Deadlines, closing soon and
  "chưa nộp" are ink with a clock icon, not red.
- **One Clay Action.** Each screen has at most one Kiln Clay Deep filled button. The header's **Đăng nhập** button is the one exception; once signed in,
  the header buttons are outlined so they never compete with the page (PX24).

## 3. Typography

**Be Vietnam Pro** for everything (self-hosted woff2, weights 400/500/600/700, `latin` + `vietnamese` subsets,
`font-display: swap`). Chosen for voice, not by reflex: it was drawn by Vietnamese designers for Vietnamese
diacritics, which stack cleanly at every size, and it is already the kiosk's face (one family across products).
Hierarchy comes from weight and size contrast inside the family. No monospace anywhere; numbers use tabular
figures instead.

### Hierarchy
- **Display** (700, clamp(2.5rem, 1.6rem + 3.6vw, 4.5rem), 1.05, -0.025em): public site hero and section openers
  only. Max ratio 1.8× min, so 200 % zoom still works.
- **Headline** (700, 1.75rem, 1.2): page title in portals ("Chọn câu lạc bộ", "Kết quả câu lạc bộ").
- **Title** (600, 1.25rem, 1.3): section and club names.
- **Body** (400, 1rem, 1.6): running text, max 68ch. `text-wrap: pretty` on paragraphs.
- **Label** (500, 0.9375rem, 0.01em): form labels, table headers, chips, hints. Table cells and names in lists use Body (1rem). Sentence case, never all caps.
- **Figure** (600, 1.125rem, `tnum` + `lnum`): counters ("37 / 40 chỗ"), lottery numbers, ranks, scores.

### Named Rules
- **Rem Only.** All font sizes in `rem` (body never below 1rem; form controls `max(1rem, 1em)` to stop iOS zoom).
  Unitless line-height. `<meta name="text-scale" content="scale">` in the root layout.
- **Balance the Headline.** `text-wrap: balance` on h1–h3 without a visible box; never on `*`.

## 4. Elevation

Flat by default; depth comes from tonal layers (canvas, containers, sheet), not shadows.

### Shadow Vocabulary
- **Lift** (`box-shadow: 0 1px 2px oklch(0.235 0.014 55 / 0.08), 0 8px 24px oklch(0.235 0.014 55 / 0.10)`): only
  a club tile while it is being dragged, and popovers/menus.
- **Sheet** (`box-shadow: 0 -1px 0 oklch(0.885 0.012 70), 0 -8px 24px oklch(0.235 0.014 55 / 0.06)`): the sticky
  bottom action bar on phones.

### Named Rules
- **Shadow Means Moving or Floating.** Nothing at rest has a shadow. No glass, no blur.

## 5. Components

### Buttons
GG2, Truong 2026-12-24: «cố gắng ít nút nhất có thể để reduce friction», «mấy cái nút đó nên nổi bật», «thêm tí viền».
Research: Hick's Law and Von Restorff (lawsofux.com), Fitts's Law and NN/g target size (1 cm), Material 3 buttons (filled sparingly, label 1-3 words).

Three levels, 4px corners, never a pill:
- **Filled (`.btn-primary`)**: at most one per view. 52px high, 17px bold, at least 10rem wide, clay fill, 1.5px darker clay border with a 3px bottom edge.
  Full width on phones for the page's main action. Inside a list row (`.btn-hang`) it is 48px and as wide as its label.
- **Tonal (`.btn-secondary`)**: the second choice, at most one per view outside repeated rows. Secondary-container fill, 1px `outline` border.
  A pressed toggle gets a 2px clay ring. Google sign-in keeps a white fill (Google's brand rule).
- **Text action (`.link-btn`)**: everything else. Clay, weight 600, underlined, at least `--tap` high.

When to use which: a button that only opens another page is a link row or text link; back and cancel are text links; repeated row actions are text
actions and only the row that needs attention gets a button; destructive actions stay behind their fold or confirmation. Labels are 1-3 words, verb first;
keep the words that state a consequence («Xoá cả thử thách này», «Gửi cho 32 học sinh»). Every function, confirmation, no-JS path and keyboard path stays;
no auto-submit on change.
- **Focus:** 3px Focus Indigo outline, 2px offset. Never remove outline.
- **Loading:** label stays; button disabled only after a valid submit. States change color only, never size.

### Chips
- **Status chips** (2px corners, never a pill, label type, icon + word): Placed (moss), Waitlist (gold), Not submitted (paper-shade +
  ink-soft), Error (rust). Club type chips: Tự do / Giới hạn / Tuyển chọn in paper-shade with ink text, differing
  by word and icon, not color.

### Cards / Containers
- Prefer plain sections with a Hairline divider and spacing over boxes. A container earns a box only when it is a
  thing the user acts on as a unit: a **club tile** or a **result block**. Radius 4px, Paper Raised, 1px
  Hairline, padding `md`–`lg`. Never nest boxes.

### Inputs / Fields
- Paper Raised, 1px Hairline, 2px radius, 48px min height, label above (never placeholder-as-label), hint below in
  Ink Quiet. Focus: Focus Indigo ring. Error: Brick Rust stroke + message below with an icon, shown via
  `:user-invalid` after blur or submit, cleared on input; on submit, focus moves to the first invalid field.
- OTP / PIN: one input with `autocomplete="one-time-code"` and `inputmode="numeric"`, not six boxes.

### Navigation
- **Phone:** top bar (logo, account button, menu; theme and language live in the menu); primary sections in a native `popover` menu.
  Sticky bottom **action bar** (Sheet shadow) for the screen's one primary action ("Lưu và tiếp tục").
- **Desktop:** top bar with inline section links; current page = Kiln Clay Deep 2px underline + `aria-current`.
  Admin adds a Paper Shade side panel for term phases.

### Single-form pages (PX9)
- Sign-in, personal code, join, sign-out: `.auth-page`, one 26rem column centred on every width, heading centred, form
  labels left. Consent uses `.is-wide` (40rem) because it is read, not filled in.
- Google button: white with an outline and the four-colour G. The email code button is the clay action.

### Ledger Rows in portals (QL1, QL2)
- `HangClb` + `.hang-ds`: one row per club or term, Hairline between rows, no box. From 60rem a row is one line: name, four fact columns of fixed
  width, one tabular figure at the inline end. A missing fact keeps its column empty; a missing rate is a word, never 0 %.
- What needs attention gets its own section and says why in one sentence with the real numbers; no status chip. Healthy rows stay two lines.
- Rules, rare admin actions and long forms sit in a native `<details>` (`.gy-mo`).

### Ranking List (signature)
- Vertical list of chosen clubs. Each row: large rank Figure in Kiln Clay Deep, club name (Title), club type chip,
  medal control, and a drag handle at the inline end. Drag via pointer on the handle only (`touch-action: none`
  scoped to the handle), a drop marker line between rows, the real row lifted (Lift shadow, scale 1.02), FLIP
  animation on release. Visible **Lên / Xuống** buttons on every row for keyboard and screen-reader users; moves
  announced in a polite live region ("Câu lạc bộ Robot, vị trí 2 trên 5").

### Seat Counter
- "37 người đã chọn / 40 chỗ" in Figure type with a thin bar (Hairline track, Ink Soft fill; Kiln Clay only when
  over capacity, with the word "Đông" so color is not the only signal). Updates every 15 s by polling, no motion
  beyond a 200 ms width transition.

### Result Block (signature)
- The student's result: club name in Headline, a **Placed** chip, then the reason as one plain sentence, and, when
  the draw decided, the **Lottery Stub**: a quiet paper ticket (raised paper, 1px dashed hairline, ink Figure-type
  number, label in ink-soft) with one small gold dot as the only gold (UI14, Truong 2026-12-15: less colourful)
  showing "Số bốc thăm 0427". Waitlist position uses the same stub. Three one-tap feedback
  buttons below.

### Public-site components (W1)
- **Ledger rows:** a definition list with a Hairline above each row (term in Title type, text in Ink Soft) replaces a card grid; used for mechanism parts.
- **Benefit boxes (PX14, asked for by Truong):** box area follows the weight of the feature. The largest box (Paper Shade, Hero type) is placing the whole school at once, with a still picture of 20 filled clubs; second is the reason for each student, with a sample result; the rest are plain bordered boxes. No icons, no equal-size grid.
- **Demo stage:** students (ink dots, names at the inline start) and clubs (Kiln Clay circles with seats held out of capacity) on Paper Shade; a held proposal is a 3px line, a pending one 1.5px, a rejection dashed. The step log is the accessible twin of the stage.
- **Small Demos (PX12, chosen by Truong; replace the PX11 Seat Board):** five demos, one task each, one tap to an answer.
  Home: *Chọn câu lạc bộ* (rank clubs, submit, see where you got in and why), the teacher demo (tap a name, read the reason).
  Between them: *Cả trường* (800 simulated dots, 20 named clubs, and a table against first come, first served that
  also shows where that way does better; once the viewer submits the first demo, their own form becomes the clay *Phiếu này* dot). How it works: the club demo (who gives up a held seat), *Ai nhanh thì
  được, so với ClubMatch* (change the submission order: the left board changes, the right one never does). Nothing plays by
  itself; every result comes from `runDemo`; each demo keeps one height in every state; only the dots move, a new answer
  fades in (200 ms, PX15), and neither happens under reduced motion. A name and its score never break across lines.
  In *Cả trường* the dots fall like sand (PX16, chosen by Truong): they speed up as they fall, fill a column from the
  bottom, spill off the rim when it is full, and the followed dot lands last and leaves a faint clay trail. This is the one place that
  eases in instead of out, and the one long animation; a dot turns green only when it has a seat. Lottery numbers carry the gold dot, scores do not.
- **Author placeholder:** a dashed Ink Quiet box with Paper Shade fill marks a section the project author writes (research question, results, commentary); it never holds drafted conclusions.

### Proposal Lines (brand motif)
- From the logo: thin radiating lines from a student dot to club circles. Used in the logo and the
  interactive demo (student proposes → club holds → rejects → next). 1.5px Lamp Ink lines, Kiln Clay circles.
  Not used as decoration inside portals.

## 6. Do's and Don'ts

### Do:
- **Do** show the reason next to every result, and the Lottery Stub (gold dot) whenever the draw decided it.
- **Do** keep each phone screen to one task with one filled button.
- **Do** use Be Vietnam Pro tabular figures for every number a student compares (seats, ranks, lottery numbers).
- **Do** give every status a word and an icon as well as a color; test at 360 px and 200 % zoom.
- **Do** wrap entrance and spatial motion in `@media (prefers-reduced-motion: no-preference)`; keep color/background
  transitions for everyone. Ease out with `cubic-bezier(0.23, 1, 0.32, 1)`.

### Don't:
- **Don't** look like a **SaaS template**: no dark hero, no gradient text (`background-clip: text`), no identical
  icon-card grids, no giant vanity metrics with tiny labels.
- **Don't** look like an **old government / school portal**: no dense default tables, no text below 0.9375rem (15px, print excluded), no
  boxes inside boxes, no default blue links.
- **Don't** look like a **kids' app**: no mascots, no candy palette, no radius above 4px on containers.
- **Don't** look like **Google Forms**: no plain white single column with no sense of the club behind each choice;
  club tiles show photo or initial, one-line description and type.
- **Don't** use `border-left`/`border-right` > 1px as a colored accent stripe on any row, card or callout.
- **Don't** use red for deadlines or "not submitted" (Red Means Wrong), or gold for anything but the draw.
- **Don't** open a modal for anything that can be inline (editing a club, confirming a rank); use native
  `<dialog>` only for destructive confirmation.
- **Don't** use `#000` text or a pure white page background, monospace, all-caps labels, glassmorphism or countdown animations.

## 7. Stability Rules (SP1): spacing and layout never move

Truong, 2026-12-21: «make the spacing constant… 10x more constant, especially when switching between modes or tabs».
Rule of thumb: **only color may change when state changes; size, space and position may not.** Enforced in part by
`web/tests/sp1_khoang_cach_co_dinh.test.ts`; every new component follows the rules below.

1. **Space comes from tokens only.** Padding, margin and gap use `--s-*`; type uses `--fs-*` and `--lh-*`; radius
   `--r-*`; touch targets `--tap`. No raw `px`/`rem` for spacing, no one-off values.
2. **Light and dark share one geometry.** The dark token block (`:root[data-theme="dark"]`) may only redefine
   color and shadow tokens, never `--s-*`, `--fs-*`, `--lh-*`, `--r-*` or `--tap`. Mode switch animates color
   properties only (`background`, `color`, `border-color`, `fill`, `stroke`, `box-shadow`, `outline-color`), never
   width, height, padding, margin or font-size; never `transition: all`.
3. **State changes keep the box.** Hover, active, selected, focus, loading and error states must not change
   border width, padding, font-weight or font-size. Reserve the space up front: a selected tab or nav link keeps a
   transparent border of the same width (`border-block-end: 2px solid transparent`) and only recolors it.
   Use `outline` (with offset) or `box-shadow` for focus rings, not `border`.
4. **Tabs and switchers have a fixed footprint.** Tab buttons keep equal height and a stable width (same weight in
   every state; if text width differs per state, use `min-inline-size` or a grid track). Panels share one
   `min-block-size` or sit in the same grid cell so switching tabs does not move the content below.
5. **Reserve room for anything that arrives late.** Images, icons, charts, avatars and embeds carry `width`/`height`
   or `aspect-ratio`. Async content (lists, results, counters) shows a skeleton or a `min-block-size` the final
   content fits into. Messages and banners appear in a reserved slot or as overlays (`position: fixed`), never by
   pushing content down.
6. **Page frame is constant.** `html` keeps `scrollbar-gutter: stable`; `body` is a full-height column
   (`min-block-size: 100dvh`) with a flexing `main`, so the footer sits at the bottom of short pages. Header height is
   `--header-h`; do not let a page override it. Content width and `.wrap` gutters are identical on every page.
7. **Numbers don't jiggle.** Counters, seat counts, timers and table figures use `.num` (`tabular-nums lining-nums`).
8. **Fonts swap without reflow.** Use the configured `next/font` with size-adjusted fallback; never switch a
   component to another font stack for a state.
   **Mode and language switches (PX23):** both use one View Transition of the whole page, never per-element color transitions: the new theme
   opens as a circle from the button (480 ms), the new language fades in over the old (260 ms). `html[data-giu-yen]` keeps entrance animations
   off until the next real page change.
9. **Reduced motion.** Any transition longer than 150 ms is skipped under `prefers-reduced-motion: reduce`.
10. **Verify, don't assume.** For a new component, measure in real Chromium in light and dark: document height,
    header height and `.wrap` left edge are equal across modes; toggling a state moves no sibling (compare
    `getBoundingClientRect()` before/after). Add the check to a test when it can be written as a CSS/token rule.

## 8. Design Laws (PX24): read before every UI change

Truong, 2026-12-23: few rounded boxes, emphasis only where it counts, stable alignment, few colors, comfortable spacing, positive UX.
Truong, 2026-12-24 (rules 7 to 15): no overload or clusters, no obvious explanations, no eyebrows, readable text, no wasted space, professional voice, few and
strong buttons, warm layered white.
Definitions: [Laws of UX](https://lawsofux.com/). They are heuristics, not proofs; when two conflict, the reader's task wins.
`web/tests/px24_luat_thiet_ke.test.ts` checks what a machine can check.

### Truong's rules
1. **Stable alignment.** One left edge for title, headings, rows and first table column; facts in fixed columns; figures end-aligned and tabular.
   A missing value keeps its slot. Markers (unread dot) hang outside the edge. Nothing shifts on load, hover, tab, theme or language (section 7;
   layout shift [CLS](https://web.dev/articles/cls) at most 0.1).
2. **Few colors.** Warm neutrals (layered white), plus clay for the one main action and text actions. Green only for done, gold only for the draw, rust only for errors.
   "Needs attention" is weight and a sentence, not a new color.
3. **Comfortable spacing, none wasted.** `xs` to `sm` inside a group, `lg` between groups in portals. Space between groups is larger than space
   inside them. If a gap explains no grouping, shrink it.
4. **Positive UX.** Say what happened and the next step, without blame: no "không hợp lệ", "bạn đã nhập sai", "invalid"
   ([NN/g](https://www.nngroup.com/articles/error-message-guidelines/)). Success names the result. An empty or healthy state is good news.
   Never soften or hide a real problem or a lost seat.
5. **Answered means gone.** A banner, cookie notice or prompt disappears at once after the answer and does not leave a second bar behind.
6. **Few rounded squares.** Radius 2 px or 4 px. Lists are Hairline rows, not stacks of boxes. A box is for one thing the user acts on as a unit.
   Pills are not used; full circles only for true circles (dots, step numbers) and thin progress bars.
7. **No eyebrows.** No small line above a page title or card title. School and term print on paper only (`.chi-in`); on admin term
   pages the back link names the term. Context that matters (club, class) goes under the title.
8. **Professional voice** (Truong: «bỏ hoàn toàn cách xưng hô thân mật»). Vietnamese text never uses «bạn», «mình», «thầy cô», «anh chị»,
   «con», «em», «nhé», «cảm ơn» or exclamation marks. Drop the subject; if it would be ambiguous, name the role («học sinh», «giáo viên»,
   «phụ huynh», «nhà trường»). Offers and warnings stay unambiguous. Short plain sentences, no «kính mời» or «quý». No « » marks on screen:
   names are written plainly (Cơ hội thứ hai); this file uses them only to quote. English: no "please"
   where not needed, no "thanks", no "your" in titles and labels. Legal, consent and draft texts change only with their own approval.
9. **Readable text.** Nothing on screen below 15 px (0.9375rem, `--fs-label`); table cells and names in lists 1rem. Levels read
   «Dễ, Trung bình, Khó».
10. **Page shape.** Main work left, secondary work right (`.hai-cot`, one column on phones, DOM order is reading order). Rare or finished
    work is a `HangGap` or `HangLienKet` row: name left, state right, the state wraps under a long name. Never fold errors, warnings,
    deadlines, pending decisions, a lost seat or an unanswered offer.
11. **One white sheet.** Page background is the warm canvas; each portal page has one white sheet from 64rem (see section 2). No shadow, no nested cards.
12. **Few buttons.** See Buttons in section 5. `web/tests/gg2_nut_mau.test.ts` checks tokens, contrast and one filled button per scene page.
13. **No overload, no clusters** («data hiện quá nhiều và cảm giác nó bị cluster lại»). A page opens on what the user must do or know now, in this phase.
    Forms for adding or editing are closed unless the list is empty. Sections that hold only a link become one group of link rows. Rows show facts; their
    controls are folded or text actions. One fact is shown once per page.
14. **Do not explain the obvious** («không overexplain mấy cái quá hiển nhiên»). Delete a sentence that repeats the heading, the button or what is visible.
    Keep consequences, deadlines, privacy and rules a user cannot guess. A title is the thing itself: «Tiếng Anh giao tiếp», not «Bạn vào Tiếng Anh giao tiếp».
    No «Trên trang này» row that repeats the headings below it (Truong, 2026-12-24).
15. **No wasted space.** At 1280 px no half-empty page: use `.hai-cot` or the full table width. Do not stretch text past the measure or add filler; a page with
    little content may stay short. Larger text is paid for with empty space, never by hiding facts.
16. **Underline every link** (Truong, 2026-12-24: «Áp dụng gạch chân đối với các liên kết ở mọi nơi»). Links, link rows, back links and text actions have a 1px
    underline, 2px on hover. Color alone is not enough: clay against body text is 2.95:1, below the 3:1 of WCAG 1.4.1 (technique G183).
    Exceptions, because their shape already says it: buttons, the logo, the bell, the VI/EN switch, tabs and the top menu (the bar under a tab means "you are here").
    Rows that open in place keep their arrow and no underline.

17. **Full, connected sentences** (Truong, 2026-12-24: the text was too clipped). Sources: Apple HIG [Writing](https://developer.apple.com/design/human-interface-guidelines/writing)
    and [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts), Material [Notifications](https://m3.material.io/foundations/content-design/notifications).
    - **Order:** what happened, why, then what to do («Học kỳ chưa có câu lạc bộ nào. Hãy thêm ít nhất một câu lạc bộ để học sinh có thể đăng ký.»).
    - Join a cause to its effect with «vì», «nên», «để», «khi» instead of two fragments or a comma. One or two sentences, three at most.
    - An action starts with «Hãy». Urgency comes from the deadline and the consequence, stated first, never from exclamation marks.
    - Sentence case. A phase name inside a sentence uses `hocKy.giaiDoanTrongCau` (lower case). Spell out «câu lạc bộ»; «CLB» only in a table column.
    - No aside in brackets on a link, button or heading. If the detail matters, it is a sentence; if not, delete it.
    - `ThongBao` with `muc`: bold title for the point, then one flowing paragraph for a single item, or a bulleted list from two items.
    - `ketQua.lyDo.*` must match the allocation engine word for word; change both together or neither.

### Laws and what they mean here
| Law | Rule here |
|---|---|
| Hick's Law, Choice Overload | At most one filled and one tonal button per view; rows use text actions. Rare options go in `<details>` or a text link. |
| Von Restorff Effect, Selective Attention | One thing per view may stand out: the filled button. If two things shout, quiet one. |
| Proximity, Common Region | Group with space first, a Hairline second, a box last. |
| Similarity, Jakob's Law | Same meaning, same look and place on every page. Links look like links. |
| Fitts's Law | The main button is large (52px, 10rem); targets at least `--tap` high ([WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) minimum is 24 px). Main action near what it acts on. |
| Miller's Law, Chunking | Split long lists and forms into named groups. Do not ask people to remember a number from another page. |
| Prägnanz, Occam's Razor | Remove an element; if nobody misses it, leave it out. |
| Tesler's Law | Complexity that stays is carried by the system (defaults, prefilled dates), not by the teacher. |
| Doherty Threshold | Feedback within 400 ms: result, skeleton or pressed state. |
| Serial Position, Peak-End Rule | What matters most goes first. End a task with a clear, polite confirmation. |
| Aesthetic-Usability Effect | A nice page can hide a usability problem: test the task, not the look. |

### Before you say a page is done
- [ ] Run the audit tool on the page, before and after (`web/scripts/soi/`: real pages with fake data, screenshots, height, buttons, width used).
- [ ] Squint test: exactly one thing stands out, and it is the right one.
- [ ] Real page in Chromium at 360 px and 1280 px, light and dark, long names, empty and full data. Left edges line up.
- [ ] Count colors, boxes and buttons. Remove one of each if you can.
- [ ] Read every message aloud: does it say the next step, without blame?
- [ ] Delete every sentence nobody would miss. No eyebrow, no familiar address, nothing under 15 px.
- [ ] No form, link, warning or deadline was lost compared with the old page.
- [ ] Every prompt that was answered is gone, also after reload.
