# PX protocol — polish experience (web + kiosk), 8 items, 4 parallel sessions

> Truong, 2026-12-20: "scan the UI/UX of the program and of every PR that may merge; make it smooth with modern
> primitives; no awkward phrasing; licensed terms/policies; 10x more professional and faster to load; keep the
> colours". Lean rules: `docs/phien/_GIAO_THUC_GON.md` (refer, do not copy). Base: `origin/main` @ `27cce3e`.

## 0. Truong's answers (final; do not ask again)
| # | Question | Answer |
|---|---|---|
| 1 | Open PRs #104–#120 | **One branch off main**: build primitives on main; open PRs adopt them after they merge. Never push to those PR branches. |
| 2 | Legal base | **Basecamp policies (CC BY 4.0) + Vietnam personal-data law**; operator left as placeholder `[TÊN ĐƠN VỊ VẬN HÀNH]`. |
| 3 | Style reference | **Stripe / Linear**: sharp type, precise details, smooth transitions. Colours stay exactly as DESIGN.md. |
| 4 | Bold ideas | **All four**: live Gale–Shapley animation, "Why this club?" card, Ctrl/⌘K palette + view transitions, dark mode + kiosk polish. |

## 1. Hard limits (every item)
- Palette = DESIGN.md tokens. Dark mode is a NEW token set with the same hues (oklch), contrast ≥ 4.5:1 text, 3:1 UI.
- No new runtime dependency in the kiosk exe (stdlib, plain CSS/JS). Web: prefer platform APIs (`<dialog>`,
  `popover`, View Transitions, `content-visibility`); a new web package only if pinned, lockfile committed, named in PR.
- No change to allocation results, priority inputs, RLS, migrations or CSV headers. `kiem_nhanh.py` 7/7.
- Copy: Vietnamese first, English second, short sentences, no jargon on student/parent pages (PRODUCT.md voice).
  Simulated numbers keep their "mô phỏng" label. Name: **Gale–Shapley**.
- `prefers-reduced-motion`: every animation has a static fallback. Keyboard reachable, visible focus (focus-indigo).
- Performance budget (landing `/vi`, mobile Lighthouse, record before/after in CHANGELOG): LCP ≤ 2.0 s, CLS ≤ 0.02,
  first-load JS of the landing not larger than before; heavy client parts (PX5, PX7, PostHog) lazy-loaded.

## 2. Items (registry: `SO_DANG_KY_33_MUC.md` § PX1–PX8)
| Item | Size | Branch (session) | What "done" means |
|---|---|---|---|
| PX0 | S | each session, first commit | `docs/ke_hoach/ux/PX_QUET_PR.md`: for PRs #104–#120 (read diffs via `gh api .../pulls/N/files`), list each new screen/component, which PX primitive it should adopt after merge, and awkward copy found. Read-only. Session A writes it; others append their section. |
| PX1 | M | `claude/px1-nen-giao-dien` (A) | `web/src/components/ui/`: Button, Field, Dialog (`<dialog>`), Toast (aria-live), Skeleton, Badge, Kbd, EmptyState; `loading.tsx` skeletons for portal routes; view transitions between pages; font/JS/image audit; PostHog init after idle + consent. 3 busiest existing screens migrated to primitives. vitest for each primitive. |
| PX2 | M | `claude/px2-che-do-toi` (A, stacked on PX1) | Night token set; `prefers-color-scheme` + toggle saved in a cookie, read on the server (no flash); all pages pass contrast test (`web/tests/` computes ratios from tokens). |
| PX7 | S | `claude/px7-bang-lenh` (A, stacked on PX2) | Ctrl/⌘K palette for admin/teacher: role-filtered routes from existing nav config + actions; native `<dialog>`, arrow keys, no new package. |
| PX4 | M | `claude/px4-dieu-khoan` (B) | Terms + Privacy rewritten (see §3). |
| PX3 | M | `claude/px3-loi-van` (B, stacked on PX4) | Copy pass over `web/messages/vi.json` + `en.json`: awkward/literal phrasing, inconsistent terms, button verbs. No key renames; glossary table in `docs/ke_hoach/ux/PX3_TU_VUNG.md`. |
| PX5 | M | `claude/px5-mo-phong-gs` (C) | Landing section: animated Gale–Shapley rounds driven by `web/src/lib/demo/engine.ts` events (propose → hold → reject), SVG, play/pause/step, keyboard, labelled "dữ liệu minh hoạ"; lazy below the fold; static step list when reduced motion. |
| PX6 | M | `claude/px6-vi-sao-clb` (C, stacked on PX5) | Student result page: "Vì sao em vào CLB này?" card showing the student's path (choice → full/held, tier, lottery number vs cut-off) using ONLY data the result page already reads under RLS. If new data is needed → "Needs Truong", ship the card with what exists. |
| PX8 | M | `claude/px8-kiosk-dep` (D) | Kiosk `style.css`/`index.html`/`js/`: same tokens as web, focus rings, consistent buttons/spacing, transitions with reduced-motion fallback, i18n via `i18n.js` only. Chromium tests of the kiosk stay green; results byte-identical. |

## 3. PX4 legal rules
- Source: github.com/basecamp/policies — check its LICENSE first; if it is not CC BY 4.0, use Automattic/legalmattic
  (CC BY-SA 4.0, then our two pages carry CC BY-SA). Credit line at the bottom of each page ("Dựa trên … , giấy phép …").
- Vietnamese law: verify by web search the CURRENT text (Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 and its guiding
  decree; Nghị định 13/2023 if still cited); cover: purpose, legal basis/consent, children (parent + child consent),
  data subject rights, retention, cross-border transfer (Singapore region), processors list (Neon, Vercel, Brevo,
  PostHog, Cloudflare Turnstile), breach notice, contact. Cite article numbers you verified; never invent one.
- Fix the false line "không có công cụ theo dõi bên thứ ba" (PostHog is used): state what PostHog records and that it
  starts only after consent.
- Placeholders: `[TÊN ĐƠN VỊ VẬN HÀNH]`, `[EMAIL LIÊN HỆ]`, `[ĐỊA CHỈ]`. Banner stays: "Bản nháp, chưa được luật sư
  rà soát". PR "Needs Truong": fill placeholders; have a lawyer or the school's legal contact review before launch.
- Not legal advice; do not claim it is "lawyer-approved".

## 4. Team and flow (per `_GIAO_THUC_GON.md` §1)
- Four Sonnet coder sessions in parallel (A, B, C, D); each M item gets one checker at the end (subagent), S self-check.
- Each item: test first → code → related tests + `kiem_nhanh.py` + web checks (CLAUDE.md "Checks") → CHANGELOG line →
  TIEN_DO line → push → PR (Before/After, Defaults I chose, Needs Truong) → `subscribe_pr_activity` → next item stacked.
- Merge: do NOT merge (Truong did not say merge on green). Leave PRs ready.
- Conflicts: `web/messages/*.json` — add new keys only inside the item's own namespace (`px1`, `px5`, …), except PX3
  which edits values. `globals.css` belongs to session A only; B/C/D put styles in their component or a new CSS file.
