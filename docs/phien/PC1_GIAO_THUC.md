# PC1: visual hierarchy (web). Size S, 1 Sonnet coder, self-check

Truong, 2026-12-26: "Our website still look pretty stale. I think it is missing the visual hierarchy."
Read CLAUDE.md, `DESIGN.md` section 8 and `_GIAO_THUC_GON.md`. Web only: no copy change, no migration, no kiosk file.

## Cause (measured in Chromium on `next start` + `scripts/cong/may_gia.mjs`, 1280 px)
- Student form: page title 28px, step title 28px (same size). Admin home: section 20px, step names 20px (same size).
- The fact that matters most (deadline, form not submitted) is 15px muted, the weakest text on the page.
- Teacher home: 5 clay links in each of 6 rows, so «Điểm danh» does not stand out (L8).
- Portals start with a 64px band between two lines that holds only the bell.

## Design (tried as an injected stylesheet at 360 and 1280 px, no overflow)
Ladder, each step visibly different: page 30 to 40, section 24, row 20, key fact 18, body 16, label 15.
```css
/* tokens.css */ --fs-page: clamp(1.875rem, 1.625rem + 1.1vw, 2.5rem); --fs-section: 1.5rem;
.page-head h1 { font-size: var(--fs-page); line-height: 1.12; letter-spacing: -0.022em; }
.portal h2, .section > h2, .prose h2, .faq-group h2, .flow-step h2, .reg-step h2, .sheet-title
  { font-size: var(--fs-section); line-height: 1.25; letter-spacing: -0.012em; font-weight: 700; }
.cot-phu h2 { font-size: var(--fs-title); font-weight: 600; }        /* side column stays quieter */
.aud h2 { font-size: var(--fs-page); line-height: 1.12; letter-spacing: -0.022em; }  /* demo titles (.mp h2) unchanged */
.gv-hang h3 { font-size: var(--fs-title); }
.gv-so dd { font-size: var(--fs-figure); font-weight: 600; }
.gv-lk a.cham, .footer-links a { color: var(--text-2); }             /* underline stays (rule 16) */
.bell-bar { border: 0; padding-block: 0; }                           /* the empty skeleton bar uses the same class */
```
- Deadline line in `DangKyForm.tsx` (`t("han")`, first child of `.reg-top`): a class of its own, `--fs-figure`, 600, `--text`. Ink, never red.
- `.dau-gon h1` keeps `--fs-title`. Edit the existing rules in place; no `!important`, no second block that overrides the first.
- Skeletons (`KhungCho.css`, `giu_cho.css`, `lib/giao_dien/khung_cho.ts`) must follow the new title sizes (L18: at most 8px of movement).
- `DESIGN.md`: frontmatter, section 3 (Page and Section levels, when to use each) and the link rule (secondary links in rows and footer are muted ink).

## Steps
1. Test first: `web/tests/pc1_phan_cap.test.ts` reads the CSS: page > section > title > figure > body, ratio page/section at least 1.2 at 360 px
   and 1.5 at 1280 px; `.reg-step h2` smaller than the page title; deadline line is not `.muted`.
2. Code, CHANGELOG, `TIEN_DO.md` line, branch file.
3. Web checks from CLAUDE.md, then `scripts/kiem-trang-cong.mjs` and `scripts/kiem-dung-yen.mjs`; look at student, teacher, admin, home at 360 and 1280 px,
   light and dark, VI and EN. «Câu lạc bộ phụ trách» stays on one line at 360 px.
4. Push once, open the PR with before/after pictures, subscribe, fix red CI. **Do not merge:** Truong looks first.

Conflicts: SP2 lot D may touch the same CSS. Rebase on `origin/main` before the push.
An existing test that pins an old size may be updated only if it is not a guard (`px24_luat_thiet_ke`, `gg2_nut_mau`, `sp1`); a guard conflict is "Needs Truong".
