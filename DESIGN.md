---
name: ClubMatch web (RB-DA)
description: Fair, explainable club allocation for schools; the web sibling of the rbda-kiosk.
colors:
  canvas: "oklch(0.9729 0.0013 106.4)"               # #f6f6f5 page background
  sheet: "oklch(1.0000 0.0000 0.0)"                 # #ffffff the one sheet per page, inputs
  container-low: "oklch(0.9579 0.0013 106.4)"        # #f1f1f0 hover, quiet layer
  container: "oklch(0.9486 0.0027 106.5)"            # #eeeeec side panels, table heads, quiet notices
  container-high: "oklch(0.9274 0.0027 106.5)"       # #e7e7e5 dialogs
  container-highest: "oklch(0.8998 0.0040 106.5)"    # #dededb strongest neutral
  on-surface: "oklch(0.2304 0.0019 106.5)"           # #1d1d1c body text
  on-surface-variant: "oklch(0.4416 0.0032 106.5)"   # #535351 muted text
  outline: "oklch(0.5652 0.0030 106.5)"              # #767674 control borders 3:1
  outline-variant: "oklch(0.8875 0.0041 106.5)"      # #dadad7 dividers
  tonal: "oklch(0.9335 0.0027 106.5)"                # #e9e9e7 second button (neutral)
  selected: "oklch(0.9150 0.0040 106.5)"           # #e3e3e0 grey wash: selected only
  on-tonal: "oklch(0.2765 0.0018 106.5)"             # #282827 text on tonal
  kiln-clay: "oklch(0.640 0.115 42)"         # #c67352 logo, brand fills, large graphics only
  kiln-clay-deep: "oklch(0.520 0.120 40)"    # #a14d2f marks in figures only (NM1)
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
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  page:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "clamp(1.875rem, 1.625rem + 1.1vw, 2.5rem)"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  section:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.012em"
  headline:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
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
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.md}"
    padding: "0.75rem 1.75rem"
    height: "52px"
  button-primary-hover:
    backgroundColor: "oklch(0.3477 0.0034 106.6)"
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
each student got their club.* Both are bright rooms and short attention: **light theme, near-neutral layered white, high contrast.**
Light is the default; since PX2 the reader can switch to a dark theme (laws L14 and L15 in section 8). Tokens are named semantically, so both themes share every rule.

Two registers share the tokens:
- **Portals (default, product register):** Restrained color. Neutrals carry 90 % of the surface; ink for the
  primary action and current selection (NM1). Fixed rem type scale (ratio ~1.25). Motion 150–250 ms,
  state only.
- **Public site (brand register; PX9, Truong 2026-12-22, replaces the clay hero band and UI10 decorative motion):**
  neutral ground, black ink, clay on the logo and its shapes only (NM1). The home page speaks to the school first
  (PX11): the headline names the pain it removes in one short line (no first-come rush; chosen by Truong). **Đăng nhập** is the primary button and
  **Vào bằng mã cá nhân** the secondary one, because students are the largest group of users; the demo is a text link (BT10, Truong 2026-12-27). School sign-up
  has its own section lower down and the research page is linked from the footer. **Benefits come first, the demos last (PX14, Truong 2026-12-22):** hero (a section of its own that fills the first screen, Display type, hairline below), benefit boxes, ways in, school sign-up,
  then the three **Small Demos** (PX12). No "sample data" lines on the page (PX22, Truong 2026-12-23); the whole-school demo, the only one with figures, introduces itself as a simulated school.
  **Opened logo (PX17, chosen by Truong 2026-12-23):** the hero holds the logo enlarged (since VL2 on the stage under the centered words, before that on the right): a clay disc, the choice list in the middle, lines to ten named clubs, one chosen in ink; behind it one small Clay Wash circle and one ink square. Flat primitives only: no shadow, no gradient. Its text stays at Label / Body size and never scales with the picture.
  **Touch feedback (PX19, asked for by Truong 2026-12-23):** each small benefit box holds one flat primitive (circle, square,
  half circle, triangle, diamond) in its corner, behind the text, in Clay Wash. A mouse over the box zooms it slightly
  (1.015) and the primitive more; a press sinks the box (0.98) and it springs back (420 ms, about 8 % overshoot) while the primitive
  grows and turns OK Wash and the Placed chip pops. `scale` only, so nothing beside it moves.
  Nothing plays by itself. Reduced motion keeps the colour change only.
  **Opening and scroll motion (PX20, asked for by Truong 2026-12-23; replaces the still logo of PX17 and the scroll-reveal ban of PX9):**
  the opened logo plays once on load, under 2 s: the disc grows, lines draw from the list to each club, names pop in turn, the chosen
  club beats once. Title, lede and buttons never wait. While scrolling, each section rises 1.5rem and goes from 35 % to full opacity over
  the first 30 % of a screen. Driven by CSS scroll timelines; without support, or with reduced motion, everything is simply there.
  **More primitives (PX21, asked for by Truong 2026-12-23):** six flat shapes sit behind the opened logo (square, circle, ring, half circle,
  small square, three dots); they pop in, sway for under 5 s and rest, follow the mouse at different depths and spread on scroll. Between the benefit boxes and
  the ways in runs one **tile band**: twelve square tiles (six per row on phones), eight shapes, clay / ink / wash only; tiles turn into place on scroll and
  turn 90° when hovered or touched. One band per page; decorative, hidden from screen readers. No endless loop.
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

## 2. Colors: near-neutral ground, ink actions (NM1)

**NM1, Truong 2026-12-30:** the pink ground with clay buttons "nhìn hơi AI"; of four palettes compared on the real pages Truong chose option C ("Làm phương án C").
This section wins over older text below that calls the neutrals warm or an action clay.
- **Ground:** near-neutral grey (`--nen` = `--surface`), no clay mixed in. Apple's `#f5f5f7` leans blue, which looks cold next to the clay logo, so ours is `#f6f6f5`.
- **Action is ink:** the filled button, links, the current tab and the chosen mark use `--action` = `--text` (cream on charcoal in dark). A link is told from text by its underline, never by color.
- **Clay is the brand:** logo, opened logo with its shapes, shape band, footer hills. `--so-lieu` (Kiln Clay Deep) marks one thing inside a figure (the part that shrinks, the student being followed), because ink on grey bars would not stand out.
- **Red, green and gold** keep their single meaning, and no button comes near red any more.
- The glow behind the devices on the home page is grey. Product pictures are retaken with `web/scripts/chup-anh-san-pham.mjs` whenever these values change.

`web/tests/nm1_nen_trung_tinh.test.ts` checks it.

OKLCH is canonical (frontmatter); hex comments are for tools that need sRGB. **PM1, Truong 2026-12-25:** «find premium upgrade to make website look more
premium. Apply design law from apple and stuff from your suggestion». This replaces the clay-tinted white of GG2. The neutrals take the roles of
[Radix Colors](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale) `sand` (steps 1-2 page, 3-5 control fills, 6 separators,
7-8 control borders, 11-12 text) with our own values; no package. Apple HIG [Color](https://developer.apple.com/design/human-interface-guidelines/color):
color is reserved for what needs emphasis, so the page and the second button are neutral and, on controls and rows, the grey wash means "selected" only.

| Role (tier 2) | Light | Dark | Use |
|---|---|---|---|
| `--surface` | #f6f6f5 | #161615 | page background (canvas): never pure white |
| `--surface-raised` | #ffffff | #252524 | the one main sheet, inputs |
| `--surface-1` | #f1f1f0 | #1c1c1b | hover, faint layer |
| `--surface-2` | #eeeeec | #212120 | side panels, table heads, quiet notices |
| `--surface-3` | #e7e7e5 | #30302f | dialogs |
| `--surface-4` | #dededb | #40403e | strongest neutral, the VI/EN mark |
| `--text` | #1d1d1c | #f2f2f0 | body |
| `--text-2`, `--text-3` | #535351 | #c0c0bd | muted text (nothing lighter is used for text) |
| `--border` | #dadad7 | #424240 | dividers, header tool borders |
| `--border-control` | #767674 | #949491 | borders that identify a control (3:1) |
| `--tonal` / `--on-tonal` | #e9e9e7 / #282827 | #3a3a38 / #ebebe9 | second button |
| `--selected` | #e3e3e0 | #40403f | selected row, tile or choice |

**Roles that differ only in dark** (DM1, Truong 2026-12-26: «dark mode to have quality as the light mode»). The light value is the token the rule used before,
so light did not change. Components read the role; `[data-theme]` appears in `tokens.css` only.

| Role | Light | Dark | Use |
|---|---|---|---|
| `--hinh-lon` | `--brand` | #813b21 | the largest decorative shape: the opened logo's disc, tiles of the shape band |
| `--hinh-dam` | `--text` | #3a3a38 | strong decorative shapes (square, ring, half disc) |
| `--hinh-nhat` | `--selected` | #2e2e2d | faint decorative shapes |
| `--dang-lam` | `--surface-1` | `--surface-3` | the step to do now: it rises, it does not sink |
| `--cham-xep` | `--ok` | #619472 | many «placed» dots at once, quieter than the green of text |
| `--noi` | `--surface-raised` | `--surface-3` | floating over the sheet: menu, toast, cookie banner |
| `--khung` | `--surface-3` | `--tonal` | skeleton bars |
| `--logo-dia` | `--brand` | `--brand` | disc of the opened logo on the home page: the bright clay in both themes. Truong's choice (2026-12-27) over L8's «dark shape under L* 35»: a darker disc did not look positive |
| `--logo-the` / `--logo-vien` | `--surface-raised` / `--text` | cream / `--c-surface` | club names and choice card: light boxes with an ink edge, so they are spotted at once on the clay |

In dark, a surface that is nearer is lighter (L14), and the logo is #d3754f and the main button is cream #f2f2f0.

**Public pages (VL1, Truong 2026-12-28).** On pages outside the
portals four roles have their own steps, in the canvas's hue; portals keep the values above, because their white sheet lies between. In dark this also makes panels visible against the page.

| Role | Token | Light | Dark |
|---|---|---|---|
| `--surface-raised` | `--am-to` | white | 0.289 L |
| `--surface-2` | `--am-2` | 0.933 L | 0.256 L |
| `--tonal` | `--am-tonal` | 0.906 L | 0.359 L |
| `--border` | `--am-vien` | 0.875 L | 0.390 L |

The benefit cards on the home page are light surfaces without a border; the sample result sits directly in its box under one line, so there is no box in a box.

**Layering.** Depth comes from tones, not shadows. From 64rem a portal page has exactly one white sheet: the main column (`.cot-chinh`), or the whole page body
when there is no side column. No drop shadow, no heavy border; the sheet's edge fades into the canvas with a halo of the sheet's own colour (NH5;
Truong, 2026-12-30), narrow on two-column pages so it never washes over text. The side column lies on the canvas. Phones have no sheet padding. Never nested cards: a block
inside the sheet is a `--surface-2` fill or plain rows. Print stays white paper.

Older names used further down: Paper Shade = `--surface-2`, Paper Raised = `--surface-raised`, Ink Soft and Ink Quiet = `--text-2`, Clay Wash = `--selected`,
Hairline = `--border` (`--border-control` on form controls).

### Accents
- **Kiln Clay** (#c67352): logo and large graphics only, never body text.
- **Ink** (`--action`): the one filled button, links, text actions, active tab underline.
- **Kiln Clay Deep** (#a14d2f): marks inside figures (`--so-lieu`) only.
- **Ledger Moss** (#416f52) + **Moss Wash**: placed, saved, success; always with a word.
- **Lottery Gold** (#815b1f) + **Gold Wash**: the lottery number and waitlist position, nothing else.
- **Brick Rust** (#a04037) + **Rust Wash**: errors and destructive actions only.
- **Focus Indigo** (#1d438c): focus ring.

### Named Rules
- **Gold Is the Draw.** Lottery numbers, and only lottery numbers, are gold. A reason that came from scores or
  priority is ink; a reason that came from the lottery shows the gold stub.
- **Red Means Wrong or Still Missing.** Rust appears only for an actual error, a destructive action, or a required step that is not done yet: form not submitted, changes
  not submitted, email not verified, challenge past its deadline (Truong, 2026-12-28). A missing step is one short line in its own box (`.notice-canh` with `TrangThai`):
  exclamation icon, words, at most one per item. It shares the width, border weight, corner and shadow of the box next to it. Deadlines and closing soon stay ink, not red.
- **One Filled Action.** Each screen has at most one filled button, in ink. The header's **Đăng nhập** button is the one exception; once signed in,
  the header buttons are outlined so they never compete with the page (PX24).

## 3. Typography

**Be Vietnam Pro** for everything (self-hosted woff2, weights 400/500/600/700, `latin` + `vietnamese` subsets,
`font-display: swap`). Chosen for voice, not by reflex: it was drawn by Vietnamese designers for Vietnamese
diacritics, which stack cleanly at every size, and it is already the kiosk's face (one family across products).
Hierarchy comes from weight and size contrast inside the family. No monospace except the invitation code (`.invite-code`); numbers are meant to use tabular
figures instead (not met yet: section 7, rule 7).

### Hierarchy
- **Display** (700, clamp(2.5rem, 1.6rem + 3.6vw, 4.5rem), 1.25, -0.02em): public site hero and section openers
  only. Max ratio 1.8× min, so 200 % zoom still works.
- **Page** (700, `--fs-page`: clamp(1.875rem, 1.625rem + 1.1vw, 2.5rem), 1.25, -0.02em): the one h1 of a portal or public page («Chọn câu lạc bộ»), and the
  audience headings of the home page. One per view.
- **Section** (700, `--fs-section`: 1.5rem, 1.25, -0.012em): the h2 that splits the main column (portal and public sections, steps of the form, sheet title).
- **Headline** (700, 1.75rem, 1.25): a result that is the point of the view (the club a student got, the date of a register).
- **Title** (600, 1.25rem, 1.3): names of rows (clubs on the teacher page), headings of the side column (quieter than the main column), and the compact
  page title `.dau-gon`, where the work below matters more than the name.
- **Body** (400, 1rem, 1.6): running text, max 54ch (`--measure`, about 73 Vietnamese characters: `ch` is the width of "0", 0.676em in this font). Emphasis inside text is 600, never the 700 of a heading. `text-wrap: pretty` on paragraphs.
- **Label** (500, 0.9375rem): form labels, table headers, chips, hints. Table cells and names in lists use Body (1rem). Sentence case, never all caps.
- **Figure** (600, 1.125rem, `tnum` + `lnum`): counters ("37 / 40 chỗ"), lottery numbers, ranks, scores.
- **Ladder (PC1, Truong 2026-12-26: «it is missing the visual hierarchy»).** Page > Section > Title > Figure > Body > Label, each step visibly different;
  `web/tests/pc1_phan_cap.test.ts` checks it. A deadline or a missed one (`.han`) is Figure size, weight 600, ink: never muted, never red. Values in rows stay regular;
  only the one that needs a decision is bold (`.gv-can`).
- **Deadline line (HD1, NH4; Truong, 2026-12-29).** The closing time in `.han`, with its state beside it in quiet text: "Đang mở." or "Đã đóng."
  (server time; it flips at the deadline without a reload). No count of days left, no red, no motion.

### Named Rules
- **Rem Only.** All font sizes in `rem` (body never below 1rem; form controls `max(1rem, 1em)` to stop iOS zoom).
  Unitless line-height. `<meta name="text-scale" content="scale">` in the root layout.
- **Room for the Marks (CHU1).** Large headings share `--lh-head` (1.25) and `--ls-head` (-0.02em): bold Vietnamese letters with stacked marks above a line with a dot below
  touch when the lines are tighter. Looser letters make more headings wrap. `web/tests/chu1_nhip_chu.test.ts` checks it.
- **Type Follows the Purpose (CHU2).** One family; size, line height and ink change with what the reader does. `web/tests/chu2_chu_theo_muc_dich.test.ts` checks it.
  - *Read* (how it works, FAQ, for schools, for students, security, research, privacy, terms; class `trang-doc`): from 48rem, 1.0625rem (`--fs-read`) at 1.7 (`--lh-read`). On phones Body stays,
    because larger text makes the two languages differ in line count (BT11). The content is ink, not muted.
  - *Look up* (`.table-wrap`): Body at 1.4 (`--lh-row`), so more rows fit and a wrapped name stays one block.
  - *Do* (forms, portals): Body at 1.6. *One result*: Headline. *First look* (home): Display.
- **Room to Grow (CHU1).** At 360px with text at 100, 130, 150 and 200 % no page scrolls sideways, no short word breaks in the middle and no label spills out of its button or figure. On phones headings and side margins are capped by `min(rem, vw)`, so body text grows most; two-column blocks are containers that fall to one column when narrow; grid columns that hold text use `minmax(0, …)`. When the public header runs out of room the
  brand name gives way and the mark stays; sign-in and menu never leave the screen. `web/scripts/kiem-phong-chu.mjs` measures every page in CI.
- **Balance the Headline.** `text-wrap: balance` on h1–h3 without a visible box; never on `*`.

## 4. Elevation

Flat by default; depth comes from tonal layers (canvas, containers, sheet), not shadows.

### Shadow Vocabulary
- **Lift** (`box-shadow: 0 4px 12px oklch(0 0 0 / 0.08)`): floating things only:
  the top bar, popovers and menus, dialogs, bars stuck to the screen edge, and a club tile while it is being dragged.
- **Fact box** (`--shadow-hop`, one faint 1px layer since NH1; with the `--vien-hop` ink edge; the control outline in dark): only fact boxes (`HopDuKien`) and the
  registration status line. The deadline line has no box.
- **Sheet** (`box-shadow: 0 -1px 0 var(--c-outline-variant), 0 -4px 12px oklch(0 0 0 / 0.08)`): the sticky
  bottom action bar on phones.

### Named Rules
- **One strength (DN2, Truong, 2026-12-30).** Every light-theme shadow is black at 8 %. Dark keeps stronger shadows, because 8 % cannot be seen there.
- **Shadow Means Moving or Floating.** Nothing at rest has a shadow, except the fact box above (Truong, 2026-12-28: flat grey boxes look too plain). Blur belongs to the materials below and nothing else.

### Materials (VL1)
Truong, 2026-12-28: "Apply apple materials and ways to improve the coloring of the website especially with the landing pages". This replaces the earlier
"no glass, no blur". Source, read that day: Apple HIG [Materials](https://developer.apple.com/design/human-interface-guidelines/materials) and
[Color](https://developer.apple.com/design/human-interface-guidelines/color). Apple's material is a separate layer for controls and navigation that floats above
the content, and is not used in the content itself. Code: `web/src/app/vat_lieu.css`; check: `web/tests/vl1_vat_lieu.test.ts`.

| Material | Token | Where | Why this thickness |
|---|---|---|---|
| Regular | `--vl-thuong` (88 % of `--nen`) | top bar | a few short words; the page still shows through |
| Thick | `--vl-day` (90 % of `--noi`) | menu, cookie notice, `.action-bar`, `.demo-dock` | sentences and links need more contrast |

- **Never on content.** Cards, rows, demos, results and club names stay opaque. Adding a selector to the material list needs a reason here.
- **At rest it disappears.** At the top of the page nothing passes under the bar, so it has no fill and no line; both arrive over the first 4rem of scroll.
- **Controls on the bar are fills, not glass on glass:** `--vl-o`, 8 % of the text color, no white box, no border. Words on the bar are ink or muted ink; full ink marks the
  line under the current page.
- **Worst case is the test.** Text keeps 4.5:1 with ink, clay, green or cream fully under the material, in both themes, without counting the blur.
- **Solid when asked.** Reduced transparency, increased contrast, forced colors, print and browsers without blur get the solid fills.
- Put `backdrop-filter` on the bar itself: it has a `view-transition-name`, so a pseudo-element inside it cannot see the page and does not blur.

## 5. Components

### Buttons
GG2, Truong 2026-12-24: «cố gắng ít nút nhất có thể để reduce friction», «mấy cái nút đó nên nổi bật», «thêm tí viền».
Research: Hick's Law and Von Restorff (lawsofux.com), Fitts's Law and NN/g target size (1 cm), Material 3 buttons (filled sparingly, label 1-3 words).

PM1, Truong 2026-12-25 (more premium), after Apple HIG [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons): flat, told apart by
style rather than size, always with a press state.

**NT1, Truong 2026-12-30:** a button label is at most 5 words and never breaks onto a second line (`white-space: nowrap`; check `web/tests/nt1_nut_gon.test.ts`);
buttons «kém nổi bật», learn from Apple: the second level is **tinted** (ink wash, ink words; clay is for the logo only, NM1), not grey. Name the action, not the sentence
(«Đóng cổng đăng ký», not «Chuyển sang đóng cổng đăng ký»). The label says what will happen when pressed; a phase name after «Sang» is not an action (Truong, 2026-12-30).

**NT2, Truong 2026-12-30** («button have to be consistent», «the lowest number of button as possible»; this replaces the tinted level of NT1 inside `main`):
a screen has at most one button, the filled one, and every button has the same size (`--nut-rong` by `--nut-cao`). Every other action, folds included, is a bold
text link. DN2 (Truong, 2026-12-30): on the narrow one-form pages (`.auth-page`) a `.btn-block` button is as wide as the fields. Exceptions that keep their own shape: pressed toggles, Google and Microsoft sign-in (same size), the cookie bar (equal choices), the header, and on phones the sticky action bar (the button takes the width left beside Back and the step count).
**NM8, Truong 2026-12-30** ("yes do it the full width"): below 40rem the filled button spans the whole column, so both edges line up and either thumb reaches it. The sticky action bar keeps its row.

Three levels, 4px corners, never a pill:
- **Filled (`.btn-primary`)**: at most one per view. 52px high, 17px semibold, at least 10rem wide, flat ink fill, no visible edge (a transparent border keeps the box size).
  Full width on phones for the page's main action. Inside a list row (`.btn-hang`) it is 48px and as wide as its label.
- **Tonal (`.btn-secondary`)**: the second choice, at most one per view outside repeated rows. Ink-wash `--tint` fill with `--on-tint` words (Apple's tinted style; clay stays on the logo, NM1), no visible border. A fold that does something (`.gy-mo > summary`) looks the same.
  A pressed toggle gets a 2px ink ring. Google sign-in keeps a white fill and an `outline` border (Google's brand rule).
- **Text action (`.link-btn`)**: everything else. Ink, weight 600, underlined, at least `--tap` high.
  The click area is wider than the words (MN3, Truong 2026-12-29: "might be off a bit but still click"): `--s-xs` on each side through `::after`, also on `a.crumb` and `a.cham`, so keep neighbours at least `--s-md` apart. **Chi tiết** reaches further into the empty space around it. Nothing visible moves.

When to use which: a button that only opens another page is a link row or text link; back and cancel are text links; repeated row actions are text
actions and only the row that needs attention gets a button; destructive actions stay behind their fold or confirmation. Labels are 1-3 words where possible and never more than 5, verb first;
keep the words that state a consequence («Xoá cả thử thách này», «Gửi cho 32 học sinh»). Every function, confirmation, no-JS path and keyboard path stays;
no auto-submit on change.
- **Focus:** 3px Focus Indigo outline, 2px offset. Never remove outline.
- **Pressed:** color step at once, in the stylesheet, so it works before scripts load (law L1 in section 8).
- **Loading:** label stays; button disabled only after a valid submit. States change color only, never size.

### Chips
- **Status chips** (2px corners, never a pill, label type, icon + word) keep a wash only when the color carries meaning: Placed or done (moss), Waitlist and
  the draw (gold), Error (rust). **Neutral chips are words** (PM1): muted text, no fill, no side padding: club types Tự do / Giới hạn / Tuyển chọn,
  Not submitted and other neutral states. They differ by word and icon, not color. A "needs attention" chip (`.chip-can`: new, pending, a count) keeps its wash.
  A disabled button keeps the grey fill and a soft solid edge (NH1: the old dashed outline read as an unfinished placeholder); the reason stands beside it (L22).
  **Plastic look (NH1, Truong, 2026-12-29):** no box inside a box, no heavy bar or frame that repeats what the text says, one faint shadow at most.

### Cards / Containers
- Prefer plain sections with a Hairline divider and spacing over boxes. A container earns a box only when it is a
  thing the user acts on as a unit: a **club tile** (outside the registration form) or a **result block**. Radius 4px, Paper Raised, 1px
  Hairline, padding `md`–`lg`. Never nest boxes.

### Inputs / Fields
- Paper Raised, 1px Hairline, 2px radius, 48px min height, label above (never placeholder-as-label), hint below in
  Ink Quiet. Focus: Focus Indigo ring. Error: Brick Rust stroke + message below with an icon, shown via
  `:user-invalid` after blur or submit, cleared on input; on submit, focus moves to the first invalid field.
- OTP / PIN: one input with `autocomplete="one-time-code"` and `inputmode="numeric"`, not six boxes.

### Navigation
- **Public pages and portals have different bars (BT3).** Public: three sections (how it works, demo, questions), theme, language, account; the research page is in
  the footer and on the home page. Inside a portal the public sections are gone: the bar holds only theme, language and sign out, and the logo opens the portal home.
- **Admin portal (BT3):** from 72rem a left side bar stays in place, with named groups (this term, school), the unread notifications, and the current page filled;
  its page tabs and the duplicate school rows on the home page are hidden there. Below 72rem the same list is in the menu. Teachers and students keep their two or three tabs.
  The side bar folds to an icon column and opens again (LG14): labels stay readable by screen readers, the current page stays filled, and the state lives in memory only
  (a stored preference would need a line in the privacy text). It opens again on a full reload.
- **Long names come first on phones (LG13).** In a table at 40rem or less, the person or club name takes the widest column and wraps; code, class and secondary figures
  sit under the name (`an-hep` with `ten-phu chi-hep`), never in columns that squeeze it. Long sentences such as reasons get their own full-width row. Print keeps every column.
- **Side bar names are short (Truong, 2026-12-27)**, starting with the page title's words; they may wrap, never scroll sideways. School days are always listed
  Monday first, never alphabetically. The page canvas is `--nen`.
- **Below 72rem (1152px):** top bar (logo, account button, menu; theme, language and sign out live in the menu); primary sections in a native `popover` menu.
  Sticky bottom **action bar** (Sheet shadow) for the screen's one primary action ("Lưu và tiếp tục").
- **From 72rem:** top bar with inline section links (narrower, the signed-in header does not fit); current page = ink 2px underline + `aria-current`.

### Single-form pages (PX9)
- Sign-in, personal code, join, sign-out: `.auth-page`, one 26rem column centred on every width, heading centred, form
  labels left. Consent uses `.is-wide` (40rem) because it is read, not filled in.
- Google button: white with an outline and the four-colour G. The email code button is the filled action.

### Ledger Rows in portals (QL1, QL2)
- `HangClb` + `.hang-ds`: one row per club or term, Hairline between rows, no box. When the list itself is 52rem wide a row is one line: name, four fact columns of fixed
  width, one tabular figure at the inline end. A missing fact keeps its column empty; a missing rate is a word, never 0 %.
- What needs attention gets its own section and says why in one sentence with the real numbers; no status chip. Healthy rows stay two lines.
- Rules, rare admin actions and long forms sit in a native `<details>` (`.gy-mo`).

### Ranking List (signature)
- Vertical list of chosen clubs. Each row: large rank Figure in ink, club name (Title), club type chip,
  medal control, and a drag handle at the inline end. Drag via pointer on the handle only (`touch-action: none`
  scoped to the handle): the real row is lifted (Lift shadow, scale 1.02) and follows the finger inside the list, the
  other rows make room so the gap shows where it lands, and the rank figures already show the new order. The page
  scrolls when the finger reaches the edge. FLIP on release. With reduced motion rows jump to place, no scale. Visible **Lên / Xuống** buttons on every row for keyboard and screen-reader users; moves
  announced in a polite live region ("Câu lạc bộ Robot, vị trí 2 trên 5").

### Registration list (NH3; Truong, 2026-12-29: approved the mockup built after studying Apple's pages)
- Every student and teacher page with tabs shares one centred reading column (46rem), so the tabs never move (NH4). Pages with two columns
  (admin, one club's attendance) keep their width. Each club is one row with a hairline under it, no box, no icon, no description, no bar: selection circle, name,
  one meta line (type, count), and a round "i" that opens the detail dialog. The circle and "i" sit on the name line; the circle keeps its width.
- With two or more school days, a row of day buttons sticks under the header and jumps to that day; the day being read is filled with ink (no second accent).
- The first day's name is already on those buttons, so its heading is for screen readers only; the per-day limit stays visible.
- **Other tabs (NH4; Truong: "làm ở mấy cái tab khác").** Lists are hairline rows: name, one plain line of facts, one action at the row end. Attendance is
  such a list, not a table. A timed thing says its state first ("Đang mở đến…", "Đã đóng lúc…"). The read-ahead club page keeps pictures and a short
  description, with the same round "i". A notice in a side column is a marked line without a box.

### Seat Counter
- In the registration list (NH3): "37 chọn / 40 chỗ" inside the row's meta line, label size, tabular figures, no bar. Updates every 15 s by polling.
- Elsewhere: Figure type with a thin bar (Hairline track, Ink Soft fill; Kiln Clay only when over capacity, with the word "Đông" so color is not the only signal).

### Result Block (signature)
- The student's result: club name in Headline, a **Placed** chip, then the reason as one plain sentence, and, when
  the draw decided, the **Lottery Stub**: a quiet paper ticket (raised paper, 1px dashed hairline, ink Figure-type
  number, label in ink-soft) with one small gold dot as the only gold (UI14, Truong 2026-12-15: less colourful)
  showing "Số bốc thăm 0427". Waitlist position uses the same stub. Three one-tap feedback
  buttons below.

### Club detail dialog (MN1)
- `.sheet` grows from the button that opened it (`--goc`, `web/src/lib/giao_dien/mo_tu_nut.ts`): scale 0.95 to 1 in 250 ms, back in 150 ms (L17). It is a transition, so closing halfway turns around from where it is. Reduced motion: it just appears.
- **Only the dialog is readable while it is open (MN3, Truong 2026-12-29: "so that the user can focus on the info of that card").** The page behind is dimmed and blurred (8px) and does not scroll. Where blur is off (reduced transparency, more contrast, no support) the dim is darker instead (`--scrim-dam`).
  The club type and the name of each fact are bold ink, the values are regular (Truong 2026-12-29).

### Public-site components (W1)
- **Ledger rows:** a definition list with a Hairline above each row (term in Title type, text in Ink Soft) replaces a card grid; used for mechanism parts.
- **Benefit cards (PX14; VL3, Truong 2026-12-28: each white box becomes "1 card slide qua lại", and the whole-school box is no longer needed).** Six white cards of equal height in one
  row that scrolls sideways; the reason for a result comes first, in the same form as the others (title, one sentence, corner shape). The next card always shows a little, so it is clear that there is more. Swipe, wheel, keyboard and two
  bare arrows centered under the cards (no box, `--tap` high, one card per press) do the same thing; at an end the arrow fades, is `aria-disabled` and keeps focus. Touch devices only swipe: no arrows. A side with more cards has a blurred edge (`.dt-mo`, `--dt-mep` wide, never over the card being read); this is the one blur outside the control layer, asked for by Truong. In dark mode the tile strip has one background (`--surface-raised`) with clay and warm gray shapes only. It never plays by itself, never loops, and jumps without motion under reduced motion.
  While a card slides in or out, its corner shape trails behind it by up to 3.5rem (MN2, `KhoiHinh.css`, CSS scroll timeline); a card that is fully in view has its shape at rest, and the words never move against the card.
  Code: `web/src/components/trang/DaiThe.tsx`. The whole-school demo stays at the end of the page.
- **Home frame (VL2, Truong 2026-12-28: "I link this style", dub.co).** Home page only; code `web/src/app/khung_ke.css`, check `web/tests/vl2_khung_ke.test.ts`.
  Taken from the reference: a centered opening (Display at weight 600), a faint 4rem line grid that fades out before it reaches the words (from 48rem), and a full-width stage
  under the words. **Sections are told apart by color, never by a line** (VL4, Truong 2026-12-28: "a more nature way to replace these, like changing color"): every second
  section is a full-width band of `--am-2`; on a band, panels and quiet buttons turn to `--am-to` (dark: buttons `--am-tonal`) so they still stand out.
  Kept from ClubMatch: the opened logo as the picture, 4px corners. No customer logos, figures or quotes, because there are none to show.
  The stage runs from `--san-dat` (clay) through the canvas to `--san-reu` (moss wash). It is the only gradient on the page and no text sits directly on it.
  The centered opening is the one exception to law 1 (one left edge). Below it every section, cards included, starts on the same left edge.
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
- **Do** use tabular figures for every number a student compares (seats, ranks, lottery numbers); see section 7, rule 7.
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
  club pages show the picture of the club's topic (V2), a short description and type; in the registration list these sit one tap away behind "i" (NH3).
- **Don't** use `border-left`/`border-right` > 1px as a colored accent stripe on any row, card or callout.
- **Don't** use red for deadlines (Red Means Wrong or Still Missing), or gold for anything but the draw.
- **Don't** open a modal for anything that can be inline (editing a club, confirming a rank); use native
  `<dialog>` only for destructive confirmation.
- **Don't** use `#000` text or a pure white page background, monospace, all-caps labels, glass on content (materials are for the floating control layer only, section 4) or countdown animations.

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
   Be Vietnam Pro has no tabular figures (`tnum`), so the ten digits in those places come from `so-deu` (BT14): a face made of
   fonts already on the device (Arial, Helvetica, Roboto, Liberation Sans), limited to U+0030 to U+0039. Nothing is downloaded;
   letters stay Be Vietnam Pro; kerning is off there, because
   Arial and Liberation pull two «1» together; a device with none of those fonts keeps the old digits. A new rule that declares `tnum` or
   `tabular-nums` is added to the `so-deu` list in `globals.css`. Check: 111 and 444 measure the same width
   (`kiem-trang-cong.mjs`), and `bt14_so_deu.test.ts` keeps the list complete.
8. **Fonts swap without reflow.** Use the configured `next/font` with size-adjusted fallback; never switch a
   component to another font stack for a state.
   **Mode switch (PX23):** one View Transition of the whole page, never per-element color transitions: the new theme opens as a circle from
   the button (480 ms).
   **Language switch (NN1, NN2):** VI and EN are one page with two sets of words. Pressing VI / EN replaces the words in place: no new page, no
   skeleton, no fade of the whole page. Scroll position, open rows and menus, typed text and running steps stay. The line being read keeps its place even when
   the text above it gets longer or shorter. The choice is remembered, and Back shows the earlier page in the chosen language.
   To keep it that way: read the language with `getLocale()` / `useLocale()`, never `params.locale` (it is always `web`); never use
   translated text or an address as a React `key` (the element would be rebuilt); keep codes in state, not sentences that are shown on screen.
   `web/tests/nn1_mot_trang.test.ts` and `web/scripts/kiem-doi-ngon-ngu.mjs` (real Chromium, in CI) check it.
   **How it moves (NN2, Truong: «mượt mà hơn»).** The mark slides between VI and EN at once (200 ms), the old words dissolve where they are
   (90 ms) and the new ones come up in the same place (200 ms).
   Only words fade: button fills, boxes and pictures hold still. Only `opacity` and, inside buttons, text `color` are animated. With reduced motion the
   words change at once. Fonts for both scripts load while the browser is idle, so a switch never waits for a font. `web/src/lib/ngon_ngu/muot.ts`;
   `web/scripts/do-muot-ngon-ngu.mjs` measures every frame in CI: press reaction under 100 ms, words at most 20 % visible when they change, no block
   moving more than 1 px, no font loaded after the press.
   **The words never wait for the server (NN3, Truong: «load chậm quá làm nó hơi lag»).** Each text cell already carries its other version (next rule), named by
   its language (`data-en`, `data-vi`, `chu-b`). A press sets `<html data-xem="en">` and `giu_cho.css` shows the version that is already there. The page then
   fetches the real thing and React puts the same words in the same place, after the fade has ended; nobody sees that step. Until it lands, links and forms
   that still point to the old language are sent to the new one (`GiuNgonNgu.tsx`). So text that skips `t.giu` / `t.ghep` / `t.doan` is also the text that lags.
   `web/scripts/do-cho-ngon-ngu.mjs` fails in CI when the first new word takes over 250 ms (400 ms on a slow phone), and `kiem-dung-yen.mjs` checks on every
   page that the words shown at the press are exactly the words of the other language's page.
   **Nothing changes place between VI and EN (NN2, Truong: «các element hay object nên được đồng bộ vị trí cho dù bất cứ ngôn ngữ nào đi nữa»).**
   Every button, row, card and heading has the same position and size in both languages. Each text cell reserves the room of the longer of its two
   versions: the other version sits in an attribute and is drawn, hidden, in the same grid cell (`web/src/i18n/giu_cho.ts`, `web/src/app/giu_cho.css`), so it
   holds at every width and text size without script, and screen readers, find-in-page and copy never meet it. When writing UI:
   - Take `useTranslations` / `getTranslations` from `@/i18n/dich` / `@/i18n/dich_may_chu`, never from `next-intl`.
   - Words on the page: `t.giu("key", { n })`. Joined words: `t.ghep((t) => ...)`. A paragraph with a link or bold words inside: `t.doan((t) => <>...</>)`,
     once around the whole paragraph. Dates: `ngayGio(...).giu(d)`. A `<select>`: add `t.chon((t) => [...])` beside the label.
     Plain `t()` is for attributes, metadata and `<option>`.
   - Something shown in one language only still renders in the other, hidden (`data-chi="en"` on a chip that exists in English only). Words inside an SVG: `ChuHinh`.
   - A link or bold word in the middle of a sentence may sit elsewhere in the line, because the two languages order words differently; its paragraph does not move.
   `web/scripts/kiem-dung-yen.mjs` compares every element of every page in VI and EN in CI; `web/tests/nn2_giu_cho.test.ts` fails on words that reserve no room.
9. **Reduced motion.** Any transition longer than 150 ms is skipped under `prefers-reduced-motion: reduce`.
10. **Verify, don't assume.** For a new component, measure in real Chromium in light and dark: document height,
    header height and `.wrap` left edge are equal across modes; toggling a state moves no sibling (compare
    `getBoundingClientRect()` before/after). Add the check to a test when it can be written as a CSS/token rule.

## 8. Design Laws (PX24): read before every UI change

Truong, 2026-12-23: few rounded boxes, emphasis only where it counts, stable alignment, few colors, comfortable spacing, positive UX.
Truong, 2026-12-24 (rules 7 to 15): no overload or clusters, no obvious explanations, no eyebrows, readable text, no wasted space, professional voice, few and
strong buttons, layered white (near-neutral since NM1).
Definitions: [Laws of UX](https://lawsofux.com/). They are heuristics, not proofs; when two conflict, the reader's task wins. The numbered laws L1 to L25, the spacing laws S1 to S13, the hierarchy laws H1 to H10 and the icon and clarity laws V1 to V16 are below.
`web/tests/px24_luat_thiet_ke.test.ts` checks what a machine can check.

### Truong's rules
1. **Stable alignment.** One left edge for title, headings, rows and first table column; facts in fixed columns; figures end-aligned and tabular.
   A missing value keeps its slot. Markers (unread dot) hang outside the edge. Nothing shifts on load, hover, tab, theme or language (section 7;
   layout shift [CLS](https://web.dev/articles/cls) at most 0.1).
2. **Few colors.** Near-neutral greys (layered white), ink for the one main action and text actions, clay for the logo (NM1). Green only for done, gold only for the draw, rust only for errors.
   "Needs attention" is weight and a sentence, not a new color.
3. **Comfortable spacing, none wasted.** `xs` to `sm` inside a group, `lg` between groups in portals. Space between groups is larger than space
   inside them. If a gap explains no grouping, shrink it.
4. **Positive UX.** Say what happened and the next step, without blame: no "không hợp lệ", "bạn đã nhập sai", "invalid"
   ([NN/g](https://www.nngroup.com/articles/error-message-guidelines/)). Success names the result. An empty or healthy state is good news.
   Never soften or hide a real problem or a lost seat.
5. **Answered means gone.** A banner, cookie notice or prompt disappears at once after the answer and does not leave a second bar behind.
6. **Few rounded squares.** Radius 2 px or 4 px. Lists are Hairline rows, not stacks of boxes. A box is for one thing the user acts on as a unit.
   Exception (Truong, 2026-12-28): four or more short facts about one item go in a fact box (`HopDuKien`): tonal, 1px ink edge and a small shadow, label above value, facts of
   one kind in one group with a Hairline between groups. Never run them together as sentences. From 60rem, club rows drop the box and use fixed columns.
   Pills are not used; full circles only for true circles (dots, step numbers) and thin progress bars.
   Exception (Truong, 2026-12-29: "reimagine" the top bar, "có thể bo tròn"): the top bar is one floating glass capsule. Inside it the buttons,
   the current menu item and the VI/EN switch are pills, the icon buttons are circles, and its menu has large corners. DN2 (Truong, 2026-12-30: "áp dụng trong các tab luôn"): portal tabs use the same pill, the current one white with the 8 % shadow. Nowhere else.
7. **No eyebrows.** No small line above a page title or card title. School and term print on paper only (`.chi-in`); on admin term
   pages the back link names the term. Context that matters (club, class) goes under the title.
   Truong, 2026-12-30: "loại bỏ tối đa eye brow text bằng mọi giá". The same goes for the small grey line under a title when it only says what the title,
   the field label or the button already says: delete it. What stays: a deadline, a figure, a status, a consequence, an empty state, legal text.
8. **Professional voice** (Truong: «bỏ hoàn toàn cách xưng hô thân mật»). Vietnamese text never uses «bạn», «mình», «thầy cô», «anh chị»,
   «con», «em», «nhé», «cảm ơn» or exclamation marks. Drop the subject; if it would be ambiguous, name the role («học sinh», «giáo viên»,
   «phụ huynh», «nhà trường»). No "!" as a sign in front of an error, announcement or instruction either, from CSS or an icon (Truong, 2026-12-26).
   Offers and warnings stay unambiguous. Short plain sentences, no «kính mời» or «quý». No « » marks on screen:
   names are written plainly (Cơ hội thứ hai); this file uses them only to quote. English: no "please"
   where not needed, no "thanks", no "your" in titles and labels. Legal, consent and draft texts change only with their own approval.
9. **Readable text.** Nothing on screen below 15 px (0.9375rem, `--fs-label`); table cells and names in lists 1rem. Levels read
   «Dễ, Trung bình, Khó».
10. **Page shape.** Main work left, secondary work right (`.hai-cot`, one column on phones, DOM order is reading order). Rare or finished
    work is a `HangGap` or `HangLienKet` row: name left, state right, the state wraps under a long name. Never fold errors, warnings,
    deadlines, pending decisions, a lost seat or an unanswered offer.
11. **One white sheet.** Page background is the grey canvas; each portal page has one white sheet from 64rem (see section 2). Soft edge only, no nested cards.
12. **Few buttons.** See Buttons in section 5. `web/tests/gg2_nut_mau.test.ts` checks tokens, contrast and one filled button per scene page.
13. **No overload, no clusters** («data hiện quá nhiều và cảm giác nó bị cluster lại»). A page opens on what the user must do or know now, in this phase.
    Forms for adding or editing are closed unless the list is empty. Sections that hold only a link become one group of link rows. Rows show facts; their
    controls are folded or text actions. One fact is shown once per page.
14. **Do not explain the obvious** («không overexplain mấy cái quá hiển nhiên»). Delete a sentence that repeats the heading, the button or what is visible.
    Keep consequences, deadlines, privacy and rules a user cannot guess. Use as few words as the meaning allows (Truong, 2026-12-29: "minimize instruction
    and words where possible"), but stay gentle (Truong, 2026-12-29): a whole sentence such as "Nếu mất phiếu thì hãy liên lạc với quản trị viên của trường.",
    never a clipped order. Say "liên lạc với", not "hỏi" or "báo", when a person must be reached. A title is the thing itself: «Tiếng Anh giao tiếp», not «Bạn vào Tiếng Anh giao tiếp».
    No «Trên trang này» row that repeats the headings below it (Truong, 2026-12-24).
15. **No wasted space.** At 1280 px no half-empty page: use `.hai-cot` or the full table width. Do not stretch text past the measure or add filler (inside a portal the measure is
    `80ch`, so a one-line note fills its card and does not break halfway; portal headings use `text-wrap: pretty`, not `balance`; Truong, 2026-12-29); a page with
    little content may stay short. Larger text is paid for with empty space, never by hiding facts.
16. **Underline every link that has no icon** (Truong, 2026-12-24: «Áp dụng gạch chân đối với các liên kết ở mọi nơi»). Links, link rows, back links and text actions have a 1px
    underline, 2px on hover. The underline is the only sign of a link, since links are ink (NM1; WCAG 1.4.1).
    NM12 with DN2: portal tabs are pills on one `--tint` track, the current one white with the 8% shadow; below 40rem they share the full width.
    NM15: folding the admin side bar slides and reveals the wider content over 300 ms (`translate` and `clip-path`, layout changes once).
    NM14: every button answers a click with one soft ring (300 ms); day tabs and the admin side menu share the sliding bar;
    a step that has just been completed draws its link, grows its tick and rings once. No confetti, no overshoot; none of it under reduced motion.
    NM13: on a tab change the white pill (day tabs and side menu: the ink bar) slides to the new tab, leading edge first and trailing edge after (340 ms); no slide under reduced motion.
    NM11 (Truong, 2026-12-30): the underline sits 0.35em below the text, under Vietnamese dots, with `text-decoration-skip-ink: none` so it never breaks.
    Back links carry an arrow, which counts as an icon, so they are underlined only on hover and focus.
    Exceptions, because their shape already says it: buttons, the logo, the bell, the VI/EN switch, tabs and the top menu (the filled pill means "you are here").
    Rows that open in place keep their arrow and no underline.
    A link with an icon in front of it (link rows, the club links of the teacher page) has no underline either (Truong, 2026-12-29: "đã có icon rồi" thì "không cần
    gạch dưới"). The underline comes back on hover and keyboard focus. Links in running text never use this exception.
    Secondary links repeated in rows (teacher page) and in the footer are muted ink (`--text-2`) with the same underline, so the one action of the row stands
    out (PC1). Links in running text are ink with an underline.

17. **Full, connected sentences** (Truong, 2026-12-24: the text was too clipped). Sources: Apple HIG [Writing](https://developer.apple.com/design/human-interface-guidelines/writing)
    and [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts), Material [Notifications](https://m3.material.io/foundations/content-design/notifications).
    - **Order:** what happened, why, then what to do («Học kỳ chưa có câu lạc bộ nào. Hãy thêm ít nhất một câu lạc bộ để học sinh có thể đăng ký.»).
    - Join a cause to its effect with «vì», «nên», «để», «khi» instead of two fragments or a comma. One or two sentences, three at most.
    - An action starts with «Hãy». Urgency comes from the deadline and the consequence, stated first, never from exclamation marks.
    - Sentence case. A phase name inside a sentence uses `hocKy.giaiDoanTrongCau` (lower case). Spell out «câu lạc bộ»; «CLB» only in a table column.
    - No aside in brackets on a link, button or heading. If the detail matters, it is a sentence; if not, delete it.
    - `ThongBao` of kind `info`: bold main sentence, info icon in front and a dark border, so it is seen first (Truong, 2026-12-29).
    - `ThongBao` with `muc`: bold title for the point, then one flowing paragraph for a single item, or a bulleted list from two items.
    - `ketQua.lyDo.*` must match the allocation engine word for word; change both together or neither.

18. **At most four presses** (Truong, 2026-12-29: "số nút cần được click phải tối đa là 4"). From the first page of a portal, every task is done in four
    presses or fewer. A link, a row that must be opened, a button and a file picker count one each, the submit included; deleting with a confirmation counts two.
    Typing, ticking and choosing from a list are the content of the task and do not count. The side bar and menu do not count as shortcuts.
    When this meets rule 13 (closed forms), the four presses win: link straight to the page, or leave the form open. Never remove a confirmation to save a press.
    Checked by `web/scripts/kiem-lan-bam.mjs` on every push and by `web/tests/lb4_toi_da_bon_lan_bam.test.ts` for the registration form.

19. **Progress is a line** (NH6; Truong, 2026-12-30: "thiết kế positive và hướng dẫn direction cụ thể"). Anything that says how far a term or a task has got is drawn
    as connected marks: green tick for done, ink dot for here, grey ring for later, a dash for a missed step (never a tick). One short phrase under the current mark
    says what to do next. `TienTrinh` (terms), `VachBuoc` (form steps) and the five-step admin list share the mark `MocTienDo`. Vertical on the right where there is
    room (admin term page; student pages from 75rem, in the free space beside the column, so nothing shifts), horizontal otherwise. On narrow screens the line is left
    out of the open registration form, which already says its step and deadline. Counts such as "12/36 đã nộp" stay as numbers.

20. **A number that matters is seen, then read** (NM2, NM3; Truong, 2026-12-30: "nội dung tôi đóng khung có thể được visualize tốt hơn"). The one or two figures a page is
    about are large, with a bar that spans the column; the words follow the figure. Bars next to each other share one scale. Every bar has its value in text. No icon is
    repeated down a list of the same kind of thing. A table sorted by a figure lets the reader flip the order from the column name (`aria-sort`).

21. **One line for everything that starts together** (NM4; Truong, 2026-12-30: "các element phải align với nhau bao gồm cả nút"). From 64rem the side column starts exactly on the top edge of
    the white sheet: the cap height of its heading, or the first Hairline of its list. The sheet's glow is shifted down so that its visible top is its real top.
    Text, Hairlines, tables and buttons in one column share the same left and right edge; a table has no outer padding and no filled header. In a list of rows,
    either every row has an icon or none has. A status sits at the end edge, never right after a name of varying length. Controls in one row share a centre line.
    Measured in Chromium at 360 and 1280 px by `web/scripts/kiem-thang-hang.mjs` (CI).
22. **Neutral is not lifeless: a state has its colour** (NM5; Truong, 2026-12-30: "nhìn không có tí sức sống nào"). Where the user records or reads a state, the state is coloured: moss for
    present or done, rust for missing, ink on grey for the neutral case. The row that needs attention carries the pale wash. Gold stays with the lottery number, clay with the logo.
    The position and the words say the same as the colour.
23. **Dates are DD/MM/YYYY** (NM6; Truong, 2026-12-30: "02/01/2027"). Two digits for day and month, four for the year, in both languages; `ngayGio` does it. Next to a weekday, day and month
    alone are enough ("Thứ Tư 30/12"). Never use the browser's own date field, which follows the language of the machine: use `ONgay`. A folded row has no small line that only counts or
    says "nothing yet"; it keeps one that carries a fact (a room) or a job waiting.

### The laws to follow (PX27)
Truong, 2026-12-24: «Tôi muốn ít nhất 10 định luật cụ thể để follow». Each law has a rule, a check that can pass or fail, and a source that was opened and read (for papers, the abstract).
A page passes when every check of the laws that touch it passes. **Evidence** says how far to trust the law: strong, mixed, or standard (an accessibility
standard or platform guideline, not an experiment). Rules and numbers marked † are project limits chosen here, not taken from a study. L* is CIE lightness, 0 to 100.

**Feedback and waiting**

| Law | Rule here | Check | Applies to | Source and evidence |
|---|---|---|---|---|
| **L1. Under 0.1 s, always** (response-time limits, Doherty Threshold) | Every press shows a reaction on the pressed control in under 100 ms, whether or not content or scripts have loaded (Truong, 2026-12-24). Within 400 ms there is a result, a skeleton or a waiting state. From 1 s the wait shows on the thing that was pressed; from 10 s L3 applies. A waiting marker may start late, up to 400 ms, so that a fast answer does not flash; the press reaction never waits. | With scripts blocked, and again with the processor slowed 4 times†: the first changed frame comes under 100 ms after the press. No control looks idle after 400 ms while its work runs. | Every button, link, tile, tab and form. How: «Under 0.1 s» below | [Kaaresoja 2014](https://consensus.app/papers/details/w:a7d85a09-5207-4b03-9995-d5f6dc969c47/?utm_source=claude_desktop): visual feedback on touch buttons best at 30 to 85 ms, rated worse from 100 to 150 ms; [NN/g](https://www.nngroup.com/articles/website-response-times/) for 0.1, 1 and 10 s; [Doherty](https://lawsofux.com/doherty-threshold/) for 400 ms (IBM, 1982). Strong. |
| **L2. Visibility of system status** | Every submit has three visible states: ready, working, then done or failed. Working blocks a second press; label and size stay. Done or failed appears where the reader is looking, with `role="status"` or `role="alert"`. | Submit buttons without a working state: 0 (search forms excepted). At 360 × 640 the message is in view without scrolling. | Every form; first the registration form, attendance, members, trial run | [Nielsen, heuristic 1](https://www.nngroup.com/articles/ten-usability-heuristics/); [WCAG 4.1.3](https://www.w3.org/WAI/WCAG21/Understanding/status-messages). Standard. |
| **L3. Honest waiting** (percent-done, labor illusion) | A wait that can pass 10 s says what is running and how long it has run. A step or a percentage appears only when the server reports it. Never fake progress and never add a delay to look thorough. | Every step name or percentage on screen maps to a server event; no progress is driven by a timer. | Trial run, PDF export, list import | [Myers 1985](https://consensus.app/papers/details/w:7264a063-41a4-4359-9634-890a44e35cc3/?utm_source=claude_desktop), [Buell and Norton](https://pubsonline.informs.org/doi/fpi/10.1287/mnsc.1110.1376). Strong that people like to see progress; the second was tested on travel and dating sites. |
| **L18. Skeleton for every content load** | When content is not there yet, the page shows a skeleton in the shape of that page (Truong, 2026-12-24: «khi load thì phải có kiểu skeleton»). What is already known (tabs, back link, title) is real and works at once. | Every route has a skeleton of its own shape group. Layout shift while loading is at most 0.1, and the title and first row move at most 8px†. | Every page; shapes and rules in «Skeletons» below | Mixed on speed: static placeholders do not always feel faster ([a 2026 comparison](https://consensus.app/papers/details/w:fa5617c5-2525-4aee-af18-9caf2ec353ed/?utm_source=claude_desktop), 20 people, preferred content that arrives part by part). A page that looks real and accepts presses early [beat both skeleton and spinner](https://consensus.app/papers/details/w:f41db219-b8e5-4b94-a5d8-a8ee89698113/?utm_source=claude_desktop), hence the real tabs and title. |

**Choosing and reading**

| Law | Rule here | Check | Applies to | Source and evidence |
|---|---|---|---|---|
| **L4. Fitts's Law** | The main button is large (52px, 10rem). Every target is at least `--tap` high (48px, 52px on touch). The main action sits next to what it acts on. | `getBoundingClientRect()` of each control is at least `--tap` high; links inside a sentence are excepted. Nothing is ever under 24 × 24. | Every control, first the icon buttons and close buttons | [Laws of UX](https://lawsofux.com/); [WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) sets 24 px, 2.5.5 sets 44 px. Strong. |
| **L5. Hick's Law, Choice Overload** | At most one filled and one tonal button per view; rows use text actions; rare options go in `<details>` or a text link. Never hide or shorten the list of clubs to make choosing easier: group it by day and make the clubs comparable. | `gg2_nut_mau.test.ts`; every open club of the day is on the page. | Every view; choosing clubs | Mixed: one meta-analysis finds [almost no average effect](https://consensus.app/papers/details/w:f0cd1c81-9839-4802-a917-7b8062771055/?utm_source=claude_desktop), a later one finds it [when the choice is hard or unfamiliar](https://consensus.app/papers/details/w:7dc60da1-d6aa-47bf-9195-013959390c46/?utm_source=claude_desktop). |
| **L6. Miller's Law, Chunking** | Split long lists and forms into named groups. Do not ask people to remember a number from another page. | A visible group has at most five fields†. A value needed here is printed here. | Forms, term setup, reports | [Cowan 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC2864034): 3 to 5 items, not 7. Strong for memory; it does not limit how long a visible list may be. |
| **L7. Jakob's Law, Similarity** | Same meaning, same look and place on every page. Links look like links. Use the native control before a custom one, and give every gesture a visible button that does the same. A press or drag can be given up before release, or undone after. | One component per meaning (`components/ui`); each drag has Lên and Xuống, and a cancelled pointer leaves the old order. | Every page | [Laws of UX](https://lawsofux.com/); [Nielsen, heuristic 4](https://www.nngroup.com/articles/ten-usability-heuristics/); [WCAG 2.5.2](https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation). Standard. |
| **L8. Von Restorff Effect, Selective Attention** | One thing per view may stand out: the filled button. If two things shout, quiet one. Decoration never outshines it, in light or dark, and a large shape never borrows a text color. | Squint test in both themes: the eye lands on the filled button or the heading. In dark, a large decorative shape stays under L* 35†. | Every view, first the home page in dark | [Laws of UX](https://lawsofux.com/). Standard; judged by eye. |
| **L9. Proximity, Common Region** | Group with space first, a Hairline second, a box last. | The gap between groups is at least twice† the gap inside them (`--s-sm` inside, `--s-lg` between). | Every page | [Laws of UX](https://lawsofux.com/). Standard. |

**Finishing and mistakes**

| Law | Rule here | Check | Applies to | Source and evidence |
|---|---|---|---|---|
| **L10. Peak-End Rule, Serial Position** | What matters most goes first. End a task with a clear, polite confirmation: what was done, whether it can still be changed, what happens next. A page that can carry bad news gives the reason and the next option, and never celebrates. Links and tabs keep one order on every page: serial position is about remembering a list, not a reason to move a destination to an end. | The confirmation of each task answers all three. No confetti or cheering on a result page. | Registration, joining, results, withdrawal | Strong [on average over 174 effects](https://consensus.app/papers/details/w:9e60ed6f-6711-4eb1-81e4-b1fa2bb766df/?utm_source=claude_desktop); weaker in [long, varied experiences](https://consensus.app/papers/details/w:d03f226f-d9e2-4eaa-b34f-54b0eddb656e/?utm_source=claude_desktop). |
| **L11. Tesler's Law, Postel's Law** | Complexity that stays is carried by the system (defaults, prefilled dates), not by the teacher. Accept what people really type or paste, then store one clean form. Tidy the form, never the meaning: spaces, dashes and case are cleaned; a value that could mean two things is shown back, not guessed; names keep their diacritics and capitals. | A code pasted with spaces, dashes or lower case works. A field the system already knows is prefilled. | Personal code, invite code, list import, term setup | [Laws of UX](https://lawsofux.com/); [RFC 9413](https://www.rfc-editor.org/rfc/rfc9413.html) on why accepting anything is not safe. Standard. |
| **L12. Error prevention, user control** | A step that changes or deletes someone's data can be undone, is checked first, or asks once and names what will be lost. Cancel is always visible. | Each delete, publish and submit meets at least one of the three. | Deleting, publishing, submitting, withdrawing | [WCAG 3.3.4](https://www.w3.org/WAI/WCAG21/Understanding/error-prevention-legal-financial-data); [Nielsen, heuristics 3 and 5](https://www.nngroup.com/articles/ten-usability-heuristics/). Standard. |

**Personal and positive**

Truong, 2026-12-24: «khi tương tác, ng dùng nên cảm thấy personal, positive và responsive». Responsive is L1, L2 and L18. The other two come from content, not from
familiar address: rule 8 (no «bạn», no exclamation marks) stays.

| Law | Rule here | Check | Applies to | Source and evidence |
|---|---|---|---|---|
| **L19. Personal: use what is already known** | A portal home opens with the reader's own situation: form state, club, day, deadline («Phiếu đã nộp lúc 20:14, còn sửa được đến 17:00 ngày 28/12»). A name appears where it identifies someone (account, the child on a parent page, a roster), never as a greeting. Drafts, theme and language are still there next time. No new student data, no guess about a student, no comparison with other students. | Each home shows at least one fact about that reader without scrolling at 360 × 640. Every such fact comes from a field that the reader or the school entered. A reload or an error loses no typed text. | Portal homes, registration, parent page, notifications | [NN/g](https://www.nngroup.com/articles/customization-personalization/): useful without effort, unsettling when a system seems to know too much. [Kim 2025](https://consensus.app/papers/details/w:872e632c-c843-4bd9-9dd6-805a0a85477e/?utm_source=claude_desktop): where people worry about privacy, using context did better than using identity. Mixed; tested on adults and marketing messages. |
| **L20. Positive: name the result and the way forward** | A confirmation names the thing that is done, and the next step if there is one («Đã lưu điểm danh Thứ tư», not «Đã lưu.»). An error starts from what can be done now and keeps what was typed (rule 4). An empty page says it is fine, or gives the first step. A result page has the same layout, motion and loading shape for every outcome: reason, then next option. No confetti, no congratulations (L10). | Confirmations that do not name their object: 0. Words of blame in `messages/`: 0. Screens for «có chỗ» and «chưa có chỗ» use the same component and the same motion. | Every message, first the save and submit confirmations | [NN/g](https://www.nngroup.com/articles/error-message-guidelines/): positive, nonjudgmental, constructive, no jokes in errors; [NN/g on tone](https://www.nngroup.com/articles/tone-voice-users/): trust mattered more than friendliness. Standard. |

**Color and dark theme**

| Law | Rule here | Check | Applies to | Source and evidence |
|---|---|---|---|---|
| **L13. Contrast** | Text at least 4.5:1; control borders, icons and focus at least 3:1, in both themes. Color is never the only sign (rule 16). A control that is off has its own grey pair†, not `opacity`, so that its label can be measured. | `px2_che_do_toi.test.ts` measures every pair of tokens; a new pair is added there first. No `opacity` on `:disabled`. | Every token pair | WCAG [1.4.3 and 1.4.11](https://w3.org/TR/WCAG/). Standard. |
| **L14. Nearer is lighter** (dark elevation) | In dark, a surface that is closer to the reader is lighter: page, then side panel, then main sheet and inputs, then dialogs and menus. A dark theme is not the light one inverted, so each role is chosen again. | The OKLCH lightness of `--surface`, `--surface-2`, `--surface-raised`, `--surface-3` rises in that order in the dark block, and the main sheet is 3 to 8 L* points† above the page. | `tokens.css`, dark block | [Apple](https://developer.apple.com/design/human-interface-guidelines/dark-mode) (base recedes, elevated is brighter), [Material 2](https://m2.material.io/design/color/dark-theme.html) (higher is lighter), [Material 3](https://m3.material.io/blog/tone-based-surface-color-m3) («surface container lowest» has the lowest emphasis). Standard. |
| **L15. Light by default, no pure black** (positive polarity) | Light is the default and dark is a choice the reader makes. The dark page is a neutral charcoal, never `#000`; text is never `#fff`; dark text is never smaller or thinner than light. | `--surface` in dark is between L* 5 and 12†; body and muted text reach 7:1 on every dark surface; no font size or weight changes with the theme (section 7). | `tokens.css`, theme switch | Mixed: dark on light read better in [several](https://consensus.app/papers/details/w:882ab7e7-e2e7-403a-b1ec-ba387e2da412/?utm_source=claude_desktop) [studies](https://consensus.app/papers/details/w:48fdf521-5105-4b9e-b1e1-790f73678555/?utm_source=claude_desktop), above all for small text, but a [small 2024 study](https://consensus.app/papers/details/w:9d3c3775-a8f2-43fb-8dba-844a2e88cf11/?utm_source=claude_desktop) found the opposite for speed. |

**Motion**

| Law | Rule here | Check | Applies to | Source and evidence |
|---|---|---|---|---|
| **L16. Safe motion** | With reduced motion nothing slides, spins, zooms or springs, and every state still shows through color, opacity and words. Nothing moves for more than 5 s beside other content, except a waiting marker while the reader waits. A skeleton pulses three times, then holds still. | Emulate reduced motion: no `transform` or `translate` animation runs and each state can still be told apart (`chuyen_dong.test.ts`). | Every animation | [WCAG 2.3.3](https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions), [WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide). Standard. |
| **L17. Short, cheap motion** | In portals motion only answers an action: 150 to 250 ms, 300 ms at most when a panel opens, ease-out. A press shows at once (0 ms in, 150 ms out), sinks 1 to 3 % and moves nothing beside it. Animate `transform` and `opacity`; a loop never animates anything else. A popover grows from the control that opened it, never from nothing (start at 0.95 or larger†). Leaving is shorter than entering. What enters or leaves eases out; what moves from one place to another eases in and out. No overshoot in portals. A thing held by the finger follows it with no easing. | No portal transition above 300 ms, except the theme switch (PX23); no `@keyframes` loop touches size, position or background. | Portals; the public site keeps PX19 to PX21 | [web.dev](https://web.dev/articles/animations-guide) for cost; [Material](https://m1.material.io/motion/duration-easing.html) for shorter exits (225 ms in, 195 ms out) and the in-and-out curve; [Kowalski](https://emilkowal.ski/ui/7-practical-animation-tips) for origin and start size (a practitioner, not a study); in [Ge 2024](https://consensus.app/papers/details/w:ce6621cb-107f-42fb-81ab-eb9eb1af4a81/?utm_source=claude_desktop) the delay after a press mattered to perceived smoothness, so shorten the wait before polishing the animation. Mixed. |

Also keep in mind: **Prägnanz, Occam's Razor** (remove an element; if nobody misses it, leave it out) and the **Aesthetic-Usability Effect** (a nice page can hide a
usability problem: test the task, not the look).

#### Under 0.1 s, loaded or not (L1)
Measured on 2026-12-24 in headless Chromium on a test page whose script never finished loading, eight presses each. Today's button style starts after 13 to 32 ms and, because of its
150 ms transition, is 90 % done after 63 to 81 ms. With no transition on the way in, it is done after 1 to 15 ms, also with the processor slowed 4 times. When a script kept the browser
busy for 400 ms, both styles showed nothing for 384 to 402 ms. So a stylesheet is enough before scripts load, and long scripts are the real risk. Not measured on a real phone.

1. **Reaction in the stylesheet.** Every pressable thing (`.btn`, `.link-btn`, tile, tab, link row, icon button, `summary`) has an `:active` style: the fill or text steps one shade
   and, when motion is allowed, sinks. No transition on the way in. No script is needed, so it works before the page has finished loading.
   Built in `web/src/app/bam.css` (PX28): one overlay (`--press`, `--press-dam` on filled buttons) on top of whatever fill the control has. A pressable thing sets
   `background-color`, never `background`, outside `@layer`, or it wipes the overlay out.
2. **Reduced motion keeps the color step.** The reaction must be visible without movement. A new color pair goes into `px2_che_do_toi.test.ts` first (L13).
3. **iPhone.** Safari applies `:active` only when the page listens for touch ([web.dev](https://web.dev/articles/add-touch-to-your-site)), and the base stylesheet turns the browser's own
   tap highlight off. Keep a tap highlight (`--press`) so that a press shows before scripts arrive. Confirm on a real iPhone.
4. **The browser is free to answer.** No script task longer than 50 ms† while a page starts, with the processor slowed 4 times†. A press handler changes the screen first and works after
   ([web.dev](https://web.dev/articles/optimize-inp)).
5. **No gap after the press.** The pressed control stays marked until the new page, its skeleton or the working state (L2) is on screen.
6. **No press is lost.** Links and forms work before scripts load ([React](https://react.dev/reference/react-dom/components/form)). A control that needs a script appears only when it works.
7. **`touch-action: manipulation`** on controls, so that the browser does not wait for a double tap.
8. **Measure it.** A Playwright test presses one control of each kind with scripts blocked, then with the processor slowed 4 times, and fails at 100 ms (`web/scripts/kiem-phan-ung.mjs`, run by `web.yml`). Google calls 200 ms good for real
   visits ([INP](https://web.dev/articles/inp)); measuring real visits of students would be new data collection, so it needs its own decision.

One limit is honest to state: a button can react only once it has been drawn. The time before that belongs to the skeleton.

#### Skeletons (L18)
A skeleton is the page itself with its words turned into bars (SK1, Truong, 2026-12-29: the skeleton must be in sync with the content that is about to load). Its shape is not drawn by hand.

0. **Where it lives.** `web/src/lib/giao_dien/hinh_trang.ts` holds one shape per portal page: the same tags and CSS classes as the page, with text lengths only, so the page's own CSS places rows and columns at every width.
   The file is generated from the simulated pages: after changing the layout of a page, run `npx next build && npx vitest run --config scripts/soi/vitest.config.ts && node scripts/rut-khung-cho.mjs` in `web/`.
   `khung_cho.ts` maps every page to its title, its tabs and a fallback shape; a new page needs a line there, a scene in `scripts/soi/canh_khung_cho.ts` and a `loading.tsx` in the folder above it
   (`px29_khung_cho.test.ts`, `sk1_khung_cho_dong_bo.test.ts`). CI measures each skeleton against its page at 360 and 1280 px (`scripts/so-khung-cho.mjs`): title within 8 px, first content within 26 px†, at least 60 %† of the area in common.
   The result page is written by hand: the same shape for every outcome, so it never hints at a result.
1. **Real first.** Tabs and any title known from the address are real text; the back link is a bar when its words come from data. Only data is a bar. Nothing in a skeleton looks pressable unless it works.
2. **Same grid.** It uses the page's own rows, column widths and `--tap` heights, and fills only the first screen.
3. **Fast loads do not flash.** The real parts show at once; the bars fade in after 150 ms†. No minimum time on screen (L3).
4. **Part by part.** When the content arrives, the title, tabs, back link and action bar hold still and only the data fades in (220 ms), with no slide. Each section replaces its own bars when its data arrives; the slowest one does not hold back the rest.
5. **Quiet pulse.** Opacity only, 1.6 s, three times, then still. No pulse with reduced motion ([WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide)).
6. **Words too.** From 1 s† «Đang tải» is visible at the bottom of the screen, where it moves nothing; from 10 s it says that loading still goes on and offers «Tải lại». Bars alone are faint for low vision
   ([Roselli](https://adrianroselli.com/2020/11/more-accessible-skeletons.html)).
7. **Screen readers.** Bars are `aria-hidden`, the region is `aria-busy`, and one `role="status"` says the words.
8. **Dark.** The bar has its own role (`--khung`), 6 to 11 L* points† from the sheet it lies on, lighter in dark and darker in light. No moving shine.
9. **Consent first.** The skeleton may show while the terms check runs; no page reads or sends data before it passes (`KhungCong.tsx`, `chanChuaDongY`).
10. **Not for everything.** Sending a form uses the working state (L2). Refreshing data that is already on screen keeps the old data. A failed load becomes a message with «Tải lại».

Left out on purpose: the Laws of UX advice that an added delay can raise trust (against L3).

### Spacing laws (SP2)
Truong, 2026-12-26: the spacing looks a little wasteful; study how GitHub, Apple and Facebook space things and give at least ten laws. Each source page was opened and read on that day.
These laws make rules 1, 3 and 15 measurable. Numbers marked † are chosen here. "Meta" is [Astryx](https://astryx.atmeta.com/docs/spacing), the design system Meta published; it is not
a measurement of facebook.com. Apple gives principles, and few numbers for web pages.

| Law | Rule here | Check | Source |
|---|---|---|---|
| **S1. One scale** | Every gap is a `--s-*` token on the 4px grid. If the value is missing, rethink the layout before adding a value. | No raw spacing value in new CSS (section 7, rule 1). | GitHub [Primer](https://primer.style/product/primitives/size/) stack gap 8, 16, 24; Meta: 4px unit, "if a value isn't on the scale, reconsider the design" |
| **S2. Tight binds, wide separates** | Label to field 4px, field to field 16px, group to group 24px, plus a heading. Hint belongs to its field: 4px. | Gap outside a group is at least 1.5 times the gap inside it†, and at least twice where nothing else marks the group (L9). | Meta [layout](https://astryx.atmeta.com/docs/layout): 4 to 8 binds, 16 to 24 separates; [NN/g](https://www.nngroup.com/articles/form-design-white-space/): label closest to its own field |
| **S3. The container owns the padding** | A box, sheet or panel sets the padding; its children have no outer margin. Never add two gaps for one separation. | Distance between two neighbours equals one token, not a sum. | Meta: "the container owns padding, and children zero their margins"; [Primer](https://primer.style/product/primitives/migrating/): gap instead of margin |
| **S4. A visible edge needs padding** | Anything that shows a fill, border or shadow, also only on hover, has at least 12px† between that edge and its text. A plain row shows no edge, so it never lifts. | For each state: if a background, border box or shadow appears, inline padding is at least `--s-sm`. | Apple [Boxes](https://developer.apple.com/design/human-interface-guidelines/boxes): padding and alignment show grouping inside a box |
| **S5. One content line** | Title, headings, labels, fields and rows of a region share one left edge. The sheet grows outward; the text does not move inward. A filled box above or below the sheet grows outward by the same amount, so the boxes line up as well as the text. | Left edges in a region differ by at most 1px. | Apple [Layout](https://developer.apple.com/design/human-interface-guidelines/layout): align elements to make them easier to scan; Meta: one content line per region |
| **S6. Fill or cap, decided first** | Tables fill their region. Text, forms and lists are capped (form 40rem). Never stretch a field to use up space. | Every region is named "fill" or "capped" in the plan of the page. | Meta: 640 for text and forms, 960 for mixed content; [GitHub](https://primer.style/product/getting-started/foundations/layout/) caps the page at 1280 |
| **S7. A side column must earn its place** | When a capped region leaves more than a third† of the sheet empty at 1280px, move real secondary work beside it (`.hai-cot`): status, summary, main action. If there is none, narrow the sheet. Never add filler. | No sheet at 1280px with an empty right third, except a short page (rule 15). | Meta: side panel 340 to 420, and no multi-column grid for one short form; GitHub: pane beside content, stacked on narrow screens |
| **S8. A field is as wide as its answer** | Number 8rem, province or job title 22rem, name or link full width. One column of fields; only a start and its end may share a row. | A number field is never wider than 10rem†. | Apple [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields): match the size to the expected text; [Primer forms](https://primer.style/product/ui-patterns/forms/): size to the value, no columns just to save height; [GOV.UK](https://design-system.service.gov.uk/components/text-input/) |
| **S9. Room around what is pressed** | Two targets that do different things are at least 8px apart, and a destructive one is never the filled button nor right beside it (`--s-lg`, or behind a fold). | Measure the gap between neighbouring targets. | Apple [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons): enough space around a button, 44pt target, no primary role for a destructive action |
| **S10. The action stays with its work** | One main action per region. Short form: under the last field, on the left edge. Form taller than the screen: sticky below the header in the side column from 64rem; on phones after the last field. A button that replaces another never appears under the pointer. | At 1280 x 800 the main action of a long form is in view at any scroll position. | Meta: actions that commit the work must stay reachable; GOV.UK [Button](https://design-system.service.gov.uk/components/button/): left edge of the form |
| **S11. Weakest separator first** | Space, then a Hairline, then a heading, then a box. Not two at once for one separation. | Remove the line: if the groups still read, leave it out. | Meta: weakest container that reads as a group; Apple Boxes: nested boxes feel busy |
| **S12. Narrow screens stack, order is by need** | Below 64rem one column, 16px side margin. What the reader must know first (a refusal, a deadline) comes before the form, whatever column it has on a wide screen. | At 360px: no sideways scroll, and the refusal reason is above the first field. | GitHub: padding follows the breakpoint, pane stacks; Apple: most important near the top and leading side |
| **S13. Center by eye, inside the drawing** | A lopsided shape (arrow, play triangle, chevron) is balanced inside its own drawing, not nudged where it is used, so it is right everywhere at once. | At 4× zoom it looks centered in its button or circle; no `margin` or `translate` at the place of use for this. | Apple [Icons](https://developer.apple.com/design/human-interface-guidelines/icons): add padding for optical alignment |

**Example text in fields.** A short example ("Ví dụ: Hà Nội") sits in an empty field, italic, in `--text-2`. The label always stays above, and anything needed to answer correctly stays below as a hint,
because the example disappears while typing. Sources disagree: Apple allows a hint in the field together with a label; [NN/g](https://www.nngroup.com/articles/form-design-placeholders/) and GOV.UK advise against it.
Truong asked for it (2026-12-26), so the example is never the only place a rule is written.

### Hierarchy laws (PC2)
Truong, 2026-12-26: the site looks stale and lacks visual hierarchy; he then gave a hierarchy instruction to improve and write down here. These laws make rule 2, rule 12 and L8 measurable.
Sources, opened and read on that day: NN/g [Visual hierarchy](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/) (V) and
[Principles of visual design](https://www.nngroup.com/articles/principles-visual-design/) (P). They are expert guidance, not experiments. Numbers marked † are chosen here.

**Before any markup, write four lines** (in the protocol or the PR body): who reads the page and in which phase; the one thing they came to do; the one main action, or "none"; stops 1, 2 and 3 of the eye.
If the four lines do not fit one page, it is two pages.

| Law | Rule here | Check | Source |
|---|---|---|---|
| **H1. Three stops, in order** | The first screen leads the eye 1, 2, 3: what this is or how it stands, what to do, what supports it. DOM order is the same order. | A person who has not seen the page names the three stops after two seconds†. | V: each element is taken in "in the order of intended importance" |
| **H2. Quiet the rest first** | To make one thing stand out, first mute, shrink or remove its neighbours. Only then make it larger. | A change that enlarges or bolds something names what became quieter in the same view. | V: "If everything is contrasted, then nothing stands out" |
| **H3. Steps the eye can see** | Page title, section, row title and body are different sizes. A lower level never looks like the one above it. | Page to section at least 1.2 at 360 px and 1.5 at 1280 px†; section to row title at least 1.2†. No two heading levels on a page compute to the same size. | V, P: scale marks importance |
| **H4. Few sizes, few big things** | One region uses at most three text sizes. At most two elements in a view are large. | Count the sizes in each region; count what is at Page size or above. | V: at most 3 sizes, at most 2 big elements |
| **H5. Three voices of text** | Ink for what must be read, muted ink for support, underlined or filled ink for the action. No fourth. Green, gold and rust are statuses with a word (rule 2), not levels. | Text colors in a view without a status: at most three. | V: no more than 3 contrast variations; never color alone |
| **H6. The value leads, its label follows** | «20» is stronger than «Học sinh». A deadline, a refusal or an unsent form is Figure size in ink, never muted. | No deadline, refusal or missing step inside `.muted`. | V: contrast shows importance |
| **H7. Only the exception is loud** | In a list, healthy values are regular weight; the one that needs a decision is bold. «Không ai» under «Vắng nhiều» stays quiet, «3 học sinh» does not. | With all-healthy data, no value in the rows is bold. | V: as H2; rule 2 |
| **H8. Three tiers of action** | Filled, then tonal, then text (section 5). At most one filled button per view, stricter than one per card. In repeated rows only the main action is full ink; the other links are muted ink and keep their underline (rule 16). | At most one full-ink link per row; `gg2_nut_mau.test.ts`. | L5, L8 |
| **H9. Rank survives the phone** | From 1280 to 360 px the order of importance does not change. The main action is on the first screen or in the bottom bar, and never apart from what it acts on. | At 360 × 640: stops 1 and 2 are visible without scrolling, or the action is in `.action-bar`. | S10, S12 |
| **H10. Unequal things look unequal** | Boxes of equal size and weight say "equally important". Use them only when that is true, as for clubs to choose from. Otherwise size follows importance, or use rows. | No grid in which every box repeats icon, title, paragraph and button. | P: size signals rank; section 6 |

**Order of tools.** Position, space, tone, weight, size, and color last. Use the first that is enough. More than two on one element is usually shouting.

**Stops for the main pages.** A new page adds its row.

| Page | 1 | 2 | 3 |
|---|---|---|---|
| Home (public) | Headline | Đăng nhập | Opened logo |
| Student, registration open | Deadline and form state | The clubs of the day | Tiếp tục |
| Student, result | Club name, or that there is no seat yet | The reason | The next option |
| Teacher home, clubs running | Club name | Điểm danh | Who is often absent, only if someone is |
| Admin home | The step in progress | Its button | What is still missing, with the number |
| Admin term | Current phase | The button to the next phase | Clubs without a teacher |

The page title is the frame of a portal page, not a stop: it may be the largest text because it says where the reader is.

**Blur test.** Take a screenshot at 360 and 1280 px, light and dark, and blur it by 5 to 10 px (V). The filled button, or stop 1 when there is none, must still stand out; groups must
still read as groups; no two neighbours may look equally heavy unless they are equal (H10). In Playwright: `document.body.style.filter = "blur(8px)"` before the screenshot.

**Left out of the original instruction, on purpose:** a smaller caption size (`--text-xs`), because nothing goes below 15 px (rule 9); labels with wide letter spacing, because muted ink
is enough; new token names, because section 2 already has a role for each; an outlined second button, because ours is tonal (PM1).

**Confirmations** travel as `?ok=<code>`: the code must be in `OK_HOP_LE` (`lib/portal/dieu_huong.ts`) and have its own sentence in both languages, or the page stays silent
(`px31_cau_chu.test.ts` checks every action).

**Bars at the bottom of the screen** (`.action-bar`, `.demo-dock`) sit at `inset-block-end: var(--cookie-cao, 0px)`. The cookie summary writes its height there while it is open, so it
never covers a button; after the answer the bar is back at the edge. A new bottom bar uses the same value (`sl1_sau_dang_nhap.test.ts`).

**A next step that is not ready** (L22) is `aria-disabled`, not `disabled`, and the reason stands right above the button («Hãy chọn ít nhất một câu lạc bộ để tiếp tục.»).

**Signed-in pages** are opened in CI on the real Next server with fake data (`web/scripts/kiem-trang-cong.mjs`): no server error, no raw message key, no sideways scroll at 360 px. A page
rendered by plain React can pass a unit test and still fail there, because a server page may not hand a function to a button.

**Submit buttons** use `components/ui/NutGui.tsx` in every form that calls the server: a spinner beside the label from 200 ms, the same label and size, no second send, and only the pressed
button spins. The look lives in one place, `.nut-cho` in `ui.css`. Search and filter forms (GET) keep a plain button; `DangMo` marks it until the page changes. A button that is off uses one
grey pair (`--surface-3`, `--text-2`), never opacity.

**Long waits** (L3) use `components/ui/DongCho.tsx` beside the submit button: the name of the work at once, the real time passed from second 3, no percentage and no step name, because the
server reports none. The note under the button and the running line share one cell, so nothing moves. Every page with `maxDuration` must have one (`px32_cho_lau.test.ts` checks).

**Links in the app** use `components/LienKet.tsx`, which keeps the page frame and shows the next skeleton at once. Plain `<a>` is for files, `/api` and anchors. A link that only changes
the query of the same page still reloads it, so that no input from the old day or filter stays behind.

### Icon and clarity laws (BT1)
Truong, 2026-12-27: study how Aave and Kamino make a page easy and premium, with Jupiter Lend as the bad example, and define at least twelve laws with the exact reason; find the icons on GitHub first.
Truong then asked to build it. Studied on that day: [Aave Pro](https://pro.aave.com/explore/earn) in full, the first seconds of [Kamino](https://kamino.com/home), and the page text and layout of
[Jupiter Multiply](https://jup.ag/lend/borrow/multiply) behind its terms window. **Seen** is an observation, not proof; papers were read as abstracts. Numbers marked † are chosen here.

These sites serve people who return every day. A student opens ClubMatch once or twice a year, so every visit is a first visit: a picture has to work without being learned.

| Law | Rule here | Why | Check | Evidence |
|---|---|---|---|---|
| **V1. A picture always has its word** | An icon that names a topic or a destination stands beside its word, also on phones. Icon-only stays limited to the few controls that have a name for screen readers (menu, bell, theme, close). | A word is understood at once; a picture must be learned first. | Hide every icon: the page is still fully usable. | [Wiedenbeck 1999](https://doi.org/10.1080/014492999119129): in the first session icons alone did much worse than words, or icons with words. Seen: both menus. |
| **V2. The picture shows the thing itself** | One simple, concrete object: a ball for Bóng rổ. Never the first letter of a name, never an abstract mark. A club without a topic gets the neutral picture. | At first sight, what counts most is how close the picture is to its meaning. | Cover the words: four of five students† name the topic. | [Isherwood 2007](https://doi.org/10.1518/001872007x200102), [Goetz 2023](https://doi.org/10.1080/0144929x.2023.2286527). |
| **V3. One icon family, one meaning each** | New icons come from [Phosphor](https://github.com/phosphor-icons/core) (MIT), copied as path data without a package, with the licence kept beside them. Two sizes†: 1.25rem beside text, 2rem on a club picture. One icon never has two meanings. | A repeated shape becomes a sign that can be trusted; mixed styles look unfinished. | One source file, two sizes. | Reasoning. Seen: Aave's Leverage icon is the same one in the menu and on its card. |
| **V4. Icons stay quieter than words** | At rest an icon is muted ink. The chosen or open one takes the color of its state, and an outline becomes filled. Size and letter weight never change with state (section 7). | The eye goes to the strongest contrast first, so quiet icons let the words lead. | Icon at least 3:1 (L13); choosing moves nothing. | Seen: Aave's icon is one step lighter than its label; Kamino fills only the open one. Aave's bolder open label is left out: it breaks section 7. |
| **V5. Name things by the goal, once** | A tab, link row or back link uses the title of the page it opens, word for word. | The same word on arrival confirms the choice; a new word makes people check again. | Compare each link with the title it opens. | Seen: Earn opens Earn; on Jupiter, Multiply opens "Amplify Exposure to Your Assets". Sharpens L7. |
| **V6. Every group has a name, two levels at most** | Links to more than about six pages† stand under plain group names. No page is more than two presses from its portal home or term page. Students have two tabs and need no menu. | A named group is skipped or searched as a whole. | Count the presses; read only the group names. | [Hornof 2001](https://doi.org/10.1145/502907.502908), [Brumby 2015](https://doi.org/10.1145/2702123.2702177), [Larson 1998](https://doi.org/10.1145/274644.274649). Sharpens L6, L9. |
| **V7. Same fact, same place, on every item** | Items of one list keep one order: picture, name, type, description, seats, state. A missing part leaves the others where they are. | The reader learns one item and then only compares. | In a list, names start on one line and states end on one line. | [Chun and Jiang 1998](https://doi.org/10.1006/cogp.1998.0681). Sharpens rule 1. |
| **V8. One fact leads each item** | Club row or tile: the name. Result: the club placed. Tiến độ: how many students have no form yet. Everything else steps down. | Two facts of equal size make the reader decide which one matters. | Blur test: one thing per item stands out, and it is the right one. | Seen: Aave, 18 px ink over 14 and 12 px grey. Sharpens H6. |
| **V9. Color belongs to the content** | No color per topic and no colored icon at rest. Full ink on an icon means chosen, like the grey wash. | In a quiet field any color is noticed, so it can carry meaning. | Strong color under 2 %† of the pixels on a portal page, each patch with a meaning. | Measured: 0.3 to 0.8 % on Aave. [Tuch 2012](https://consensus.app/papers/details/w:64c01ca4-5200-48e1-966f-12b6054e7f73/). Sharpens rule 2. |
| **V10. Two near-white tones and a thin line** | Confirms section 4. No circle, square or tint is drawn behind an icon. | More edges are more clutter. | No box in a box; no shape behind an icon. | [Henderson 2009](https://doi.org/10.1167/9.1.32). |
| **V11. One strong button per screen** | Confirms L8 and H8. A filled icon never sits beside the filled button. | One strong shape needs no searching; a second one halves its effect. | Filled shapes next to the main button: none. | Seen: Aave has one black button. |
| **V12. Open on the choices, not on a welcome** | While registration is open, a student without a form lands on the clubs of the first day, under the deadline. | People understand a page by its contents; an empty welcome costs a press. | At 360 × 640 the first club is in view. | Seen: without a wallet, Aave's Home opens Earn. Sharpens L19, rule 13. |
| **V13. A control shows its current setting** | A filter or sort shows its value on the control, the list says how many items are shown, and one press clears it. | A list with a hidden filter looks like missing data. | From a screenshot, a stranger can tell how the list is filtered. | Seen: "Sort by: APY". |
| **V14. Explain a hard word where it stands** | Only words a reader cannot guess (Tuyển chọn, Giới hạn, số bốc thăm), opened by a press, never by hover alone. A consequence, a deadline or a lost seat is never behind it (rules 10 and 14). | Those who know are not slowed; those who do not are not sent elsewhere. | Works by touch and by keyboard. | [Carroll 1984](https://doi.org/10.1145/358198.358218). |
| **V15. Loading already has the final shape** | Confirms L18. The place of an icon is reserved, and no notice is inserted above content that already shows. | Nothing may move under the finger. | As L18, also with a notice present. | Measured: on Jupiter a late promotion pushed the heading about 93 px. |
| **V16. Nothing stands in front of the first look** | No window, promotion or tour over a page that just opened. The cookie notice never covers the main button. | The first seconds decide what a visitor thinks the place is. | At 360 × 640, first visit: title and main button in view. | [Bailey 2006](https://doi.org/10.1016/j.chb.2005.12.009): interruptions lower performance and mood. Sharpens rule 5. |

**Not copied, on purpose:** grey text below 4.5:1 (Aave: 3.94:1), 11 px headings in capitals, pills, names cut short, trend lines or rankings of clubs (they push students toward the crowd instead of their own
order), a side menu for students, a dark or gradient banner, headlines that fade in late, promotion cards.

**Where the destination icons are (BT2).** Portal tabs, link rows, the menu on phones and the three ways in on the home page. Path data is in
`web/src/lib/giao_dien/hinh_di.ts` (regular, plus fill for the current tab), one picture for one destination. A bar with three tabs drops its pictures below 26rem.

**The footer (BT4, Truong's example).** Brand and one line on the left, four named columns, a thin rule, then a band of hills in our own colors
(`components/CanhDoi.tsx` with a fine grain). It is the one place with scenery: text never sits on the hills, and working pages show only the legal links.
The whole footer fits under the header in a short desktop window (1900 × 700), so the hills stay between 7rem and 10rem and follow the window height (BT7).

**Where no icon goes.** The benefit boxes on the home page stay without icons (PX14), and "no identical icon-card grids" (section 6) stands. Club tiles are the one exception, because clubs to choose from are truly
equal (H10).

### Waiting, empty and hidden things (BT8)
Truong, 2026-12-27: a list of eight design words and eleven pictures of rules; research them and update this file. Visual hierarchy (H1 to H10), proximity
(L9, S2), skeletons (L18), labels above fields (section 5) and press feedback (L1, L17) were already here. These are the rules that were missing.
The pictures were treated as material, not as proof.

| Law | Rule here | Why | Check | Source and evidence |
|---|---|---|---|---|
| **L21. An empty place says what to do** | An empty list says what will appear there and gives the first step as a link or button when the reader can take it. If only someone else can act, it names who. If all is well, it says so (L20). | «Nothing here» reads as a fault and ends the path. | `EmptyState` (title and description) or two sentences. A lone «Chưa có X.» with no next step: 0. | [NN/g](https://www.nngroup.com/articles/empty-state-interface-design/): show status, teach, give a direct path. Expert guidance. |
| **L22. Say why a button is off** | Prefer a button that stays on and answers a press with what is missing. If it must look off: `aria-disabled`, the reason in words right beside it, linked with `aria-describedby`. A control at the end of its range (Lên on the first row) is excepted: its place says why. | A grey button with no reason looks broken, and `disabled` takes it away from the keyboard. | Every `disabled` or `aria-disabled` has a visible reason beside it, or is an end control. | [GOV.UK](https://design-system.service.gov.uk/components/button/): disabled buttons confuse some users, avoid them if possible. Standard. |
| **L23. Show where the task ends** | First remove steps. A task that still takes more than one screen says where the reader is, in words and figures («Câu 2 trên 5»), with a total only when it is certain and counts every screen that has its own button. No bar that moves unevenly (L3). | A reader with five minutes between classes needs to know if there is time. | Each step of a multi-screen task shows its position. | [GOV.UK question pages](https://design-system.service.gov.uk/patterns/question-pages): test without one first. Mixed: in [32 experiments](https://research.google/pubs/where-am-i-a-meta-analysis-of-experiments-on-the-effects-of-progress-indicators-for-web-surveys/) a steady indicator did not reliably reduce quitting, and a slow-then-fast one raised it (surveys, not school forms). |
| **L24. Act ahead of the server only when being wrong costs nothing** | The screen may show a result before the server answers only for a change the reader makes to their own view, that they can reverse, and that harms nobody if it fails (theme, language, order before Nộp). Never for sending a form or ranking, a seat, a result, attendance, an invite or a deletion: those show working until the server confirms (L2). A failure puts the old value back and says so. | A student who believes a form was sent when it was not can lose a seat. | No «done» state on submit, publish, delete or attendance before the server's answer. | [React](https://react.dev/reference/react/useOptimistic): when the action fails the guessed value is dropped, without a message unless one is written. Reasoning from L2 and L3. |
| **L25. Two levels, never a fold inside a fold** | The basics are on the page; the rest is one press away. Fold only what some readers need; errors, deadlines and pending decisions never (rule 10). The summary names what is inside. | Each further level hides things from the person who does not know they are there. | No `<details>` inside a `<details>` or a `HangGap`. | [GOV.UK details](https://design-system.service.gov.uk/components/details/): do not hide what most users need. [Nielsen](https://uxtigers.com/post/progressive-disclosure): stop at two levels; his estimate, not a measurement. |

**Not taken from the pictures, on purpose:**
- Cursor and hover tricks (tilt, cursor line, drag cursor, wide ticket, row inset), stretching knobs, arcs, staggered rows, a success pulse, blur fades, rubber
  banding: decoration (section 1), most readers are on phones, a pulse celebrates (L10), and stagger delays content. `layoutId` belongs to a library the site does not use.
- «Use cards to group»: space first, box last (L9, rule 6). «Put the important tab at the end»: see L10. «Accept any format»: see L11.
- «Instant within 0.4 s»: 0.1 s is what reads as instant; 400 ms is the limit for a result or a waiting state (L1).
- One press that approves many students at once: each approval is a decision about one child; not adopted without a separate choice.
- Swipe and hold gestures for new actions: hidden from a first-time reader, and every visit here is nearly a first visit (BT1).

### How each law is checked (BT15)
Truong, 2026-12-27 (design action plan, action 16): stop adding laws; every law is checked by a test or marked as advice.
**test** = the check fails when the rule is broken. **partly** = a check covers only some pages or one half of the rule; the rest is read by eye.
**advice** = nothing automatic; use the list under «Before you say a page is done». Today: 2 test, 29 partly, 33 advice.
Names are files in `web/tests/` (`.test.ts`) or `web/scripts/` (`.mjs`). A new law gets a row here, or `bt15_cach_kiem_luat.test.ts` fails.

| Law | Checked | By |
|---|---|---|
| L1 | test | px28_phan_ung_khi_bam, kiem-phan-ung |
| L2 | partly | px30_nut_gui |
| L3 | partly | px32_cho_lau |
| L4 | partly | gl8_tro_nang |
| L5 | partly | gg2_nut_mau, gl8_tro_nang |
| L6 | advice |  |
| L7 | partly | px32_cho_lau |
| L8 | partly | px2_che_do_toi |
| L9 | advice |  |
| L10 | advice |  |
| L11 | advice |  |
| L12 | advice |  |
| L13 | partly | px2_che_do_toi, px28_phan_ung_khi_bam |
| L14 | test | px2_che_do_toi |
| L15 | partly | px2_che_do_toi |
| L16 | partly | chuyen_dong, px28_phan_ung_khi_bam |
| L17 | partly | nn2_doi_ngon_ngu_muot, px28_phan_ung_khi_bam, mn1_mo_tu_nut |
| L18 | partly | px29_khung_cho |
| L19 | partly | px31_cau_chu |
| L20 | partly | px31_cau_chu |
| L21 | partly | bt13_nut_noi_vi_sao |
| L22 | partly | bt13_nut_noi_vi_sao |
| L23 | advice |  |
| L24 | advice |  |
| L25 | partly | bt13_mot_tang_gap |
| S1 | advice |  |
| S2 | partly | sp2_khoang_cach |
| S3 | advice |  |
| S4 | advice |  |
| S5 | advice |  |
| S6 | advice |  |
| S7 | advice |  |
| S8 | advice |  |
| S9 | advice |  |
| S10 | advice |  |
| S11 | advice |  |
| S12 | partly | kiem-trang-cong |
| S13 | advice |  |
| H1 | advice |  |
| H2 | advice |  |
| H3 | partly | pc1_phan_cap |
| H4 | advice |  |
| H5 | advice |  |
| H6 | partly | pc1_phan_cap |
| H7 | partly | pc1_phan_cap |
| H8 | partly | gg2_nut_mau |
| H9 | advice |  |
| H10 | advice |  |
| V1 | partly | bt1_chu_de |
| V2 | advice |  |
| V3 | partly | bt1_chu_de |
| V4 | partly | bt1_chu_de |
| V5 | advice |  |
| V6 | advice |  |
| V7 | advice |  |
| V8 | advice |  |
| V9 | partly | bt1_chu_de |
| V10 | partly | bt1_chu_de |
| V11 | partly | gg2_nut_mau |
| V12 | advice |  |
| V13 | advice |  |
| V14 | advice |  |
| V15 | partly | px29_khung_cho |
| V16 | advice |  |

### Before you say a page is done
- [ ] Run the audit tool on the page, before and after (`web/scripts/soi/`: real pages with fake data, screenshots, height, buttons, width used).
- [ ] Spacing laws S1 to S13: hover every row, and look at 1280 px for an empty right third (S4, S7).
- [ ] Icon and clarity laws V1 to V16: hide the icons and the page still works; one family, no shape behind an icon, no color per topic.
- [ ] Hierarchy laws H1 to H10: the four lines and the three stops are written down, and the blur test passes at 360 and 1280 px.
- [ ] Real page in Chromium at 360 px and 1280 px, light and dark, long names, empty and full data. Left edges line up.
- [ ] Count colors, boxes and buttons. Remove one of each if you can.
- [ ] Block scripts and press each kind of control: it reacts under 100 ms (L1). Load the page slowly: its own skeleton shows and nothing jumps (L18).
- [ ] Press every submit on a slow network: it shows it is working, a second press does nothing, and the answer is in view (L1, L2).
- [ ] Dark: nearer surfaces are lighter, and no decoration is brighter than the main button (L8, L14). Reduced motion: every state is still clear (L16).
- [ ] Empty lists name the next step (L21), every off button says why (L22), every multi-screen task shows its position (L23), no fold inside a fold (L25).
- [ ] Read every message aloud: does it say the next step, without blame?
- [ ] Delete every sentence nobody would miss. No eyebrow, no familiar address, nothing under 15 px.
- [ ] No form, link, warning or deadline was lost compared with the old page.
- [ ] Every prompt that was answered is gone, also after reload.
