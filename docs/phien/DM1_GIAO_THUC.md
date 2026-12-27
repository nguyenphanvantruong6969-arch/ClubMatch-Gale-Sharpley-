# DM1: dark mode as good as light mode (web). Size S, 1 Sonnet coder, self-check

Truong, 2026-12-26: "I need dark mode to have quality as the light mode. Rn it doesnt seem like it especially with the hierarchy and its liveless."
This is the choice `DESIGN.md` was waiting for (Known gaps, "Open: new dark colors"). Read CLAUDE.md, `DESIGN.md` section 8, `_GIAO_THUC_GON.md`.
Web only. Light mode must not change by one pixel. No copy change, no migration, no kiosk file.

## Cause (measured on the real pages, dark)
- The sheet (L* 4.1) is darker than the page (6.1): a hole (L14). Muted text is almost as bright as body text: the contrast ratio body/muted is 1.32 (light: 2.25).
- Second button and "selected" share one brown (#53433e). Neutrals have almost no chroma, the action is a pale peach: lifeless.
- Home: black shapes turn cream and the disc is as bright as the button (L8).

## Design (tried as an injected stylesheet on 10 pages at 360 and 1280 px, VI). Change the dark block of `tokens.css` to:
```css
--c-surface: unchanged (0.1899 0.0053 39.4);   /* so MAU_THANH stays */
--c-low: oklch(0.214 0.011 50);        --c-container: oklch(0.232 0.012 50);   --c-lowest: oklch(0.256 0.013 50);
--c-high: oklch(0.292 0.015 50);       --c-highest: oklch(0.350 0.017 50);
--c-on-surface: oklch(0.955 0.012 75); --c-on-variant: oklch(0.785 0.018 65);
--c-outline: oklch(0.620 0.022 55);    --c-outline-variant: oklch(0.365 0.016 50);
--c-tonal: oklch(0.335 0.016 50);      --c-on-tonal: oklch(0.930 0.014 70);    --c-selected: oklch(0.330 0.050 42);
--c-clay: oklch(0.660 0.130 42);       --c-clay-deep: oklch(0.755 0.130 46);   --c-clay-deeper: oklch(0.815 0.110 50);
--c-moss: oklch(0.770 0.085 155);      --c-moss-wash: oklch(0.320 0.050 155);
--c-gold: oklch(0.830 0.125 82);       --c-gold-wash: oklch(0.335 0.060 80);
--c-rust: oklch(0.775 0.125 20);       --c-rust-wash: oklch(0.320 0.070 22);   --c-indigo: oklch(0.790 0.105 262);
--ink-tint: oklch(0.955 0.012 75 / 0.10); --press: oklch(0.955 0.012 75 / 0.08);
```
New roles, in BOTH blocks. The light value is the token the rule uses today, so light stays the same:

| Role | Light | Dark | Used by |
|---|---|---|---|
| `--hinh-lon` | `var(--brand)` | oklch(0.440 0.105 40) | `.ll-nen`; tiles `.dai-hinh`: fill of a and d, background of c |
| `--hinh-dam` | `var(--text)` | oklch(0.350 0.050 45) | `.kh-vong`, `.kh-nua`, `.ll-vuong`; tiles: fill of b, background of d |
| `--hinh-nhat` | `var(--selected)` | oklch(0.300 0.035 45) | `.ll-tron`; tiles: background of a, fill of c |
| `--dang-lam` | `var(--surface-1)` | `var(--surface-3)` | `.thuat-si > li[aria-current="step"]`: the step to do now must rise, not sink |
| `--cham-xep` | `var(--ok)` | oklch(0.620 0.075 155) | `.o-hinh circle`, `.mp-truong circle[data-co]`: many dots, so quieter than the text green. NOT yet seen on screen: look at it |

Small logo in the header keeps `--brand`. Components use the roles; no `[data-theme]` selector outside `tokens.css`, no `!important`.
Measured: page 6.1, panel 10.8, sheet 13.6, dialog 17.7 L*; body text 12.3:1 or more and muted 7.1:1 or more on those four; button label 8.1:1; body/muted 1.73.

## Steps
1. Test first, in `px2_che_do_toi.test.ts` (add only, weaken nothing): L14 order and sheet 3 to 8 L* above the page; body and muted text at least 7:1 on
   `--surface`, `-2`, `-raised`, `-3` in dark; body/muted ratio at least 1.6; `--tonal` differs from `--selected`; the three `--hinh-*` under L* 35 in dark;
   every new role's light value is the one in the table; add the pairs `--text`, `--text-2`, `--action` on `--dang-lam`.
2. Code. Then search for places that assumed the old order: `--surface-1` or `--surface-2` on the sheet, `--surface-raised` used as a text or line colour
   (`Logo.tsx`, `.ll-tia`, `.ll-clb.la-chon`, `.gy-*`), the skeleton, the cookie bar, dialogs, menus, toasts.
3. `DESIGN.md`: Dark column of section 2, new roles, remove the L8 (dark shapes) and L14 rows from Known gaps and the "Open" paragraph on dark colors.
   Do not edit the hierarchy laws of PR 217 (same file, other section). `CHANGELOG.md`, `TIEN_DO.md` line, branch file.
4. Web checks from CLAUDE.md plus `scripts/kiem-trang-cong.mjs`, `scripts/kiem-dung-yen.mjs`, `scripts/kiem-phan-ung.mjs`.
5. Look in Chromium at 360 and 1280 px, dark, VI and EN: home, sign-in, student form and result, teacher, admin home, term, members; also one open dialog,
   one menu, an error field, a selected club, a disabled button, hover and focus. Blur test (8 px): the eye lands on the title, then the filled button.
   Light: screenshots before and after must be identical.
6. Push once, open the PR with light / old dark / new dark pictures, subscribe, fix red CI. **Do not merge:** Truong looks first.

If a pair fails, move the lightness of that colour by the smallest step and note it under "Defaults I chose". A conflict with a guard is "Needs Truong".
PC1 (`claude/pc1-phan-cap-chu`) edits sizes in the same CSS files: touch only colour declarations, rebase on `origin/main` before the push.
