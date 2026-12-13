# Branch handoff: claude/w1-trang-gioi-thieu

Status: PLANNED 2026-12-10 (Opus). Not started. Base: `claude/w0-web-khung` @ `f1efe56` (W0 not merged yet).

## Feature / goal
W1 (web) of `docs/ke_hoach/web/KIEN_TRUC_WEB.md` §7.1 / §10: the public site in `web/`, VI/EN, built on the design
system (`DESIGN.md`, `PRODUCT.md`, `docs/ke_hoach/web/tokens.css`, visual reference `BO_THIET_KE.html`). Pages:
home, how it works, interactive algorithm demo, research page for VISEF judges, FAQ, privacy + terms DRAFTS,
contact. Outcome: a link Truong can send to judges and schools. No accounts, no database, no kiosk code change.

## Plan (written by Opus; ticked by Sonnet)
Size M (`docs/phien/W1_GIAO_THUC.md`). L1–L3 must-ship; L4 must-ship except boxes marked optional.

### L1 — design system + site shell + locale routing
- [x] Tokens: copy `docs/ke_hoach/web/tokens.css` → `web/src/app/tokens.css`, map tier-2 tokens into Tailwind v4
      `@theme` in `globals.css`; remove `slate`/`amber` defaults from W0's page. Be Vietnam Pro via `next/font/google`
      (400/500/600/700, subsets `latin` + `vietnamese`, `display: swap`); `<meta name="text-scale" content="scale">`.
- [x] Locale in the URL for SEO and sharing: `/` = vi, `/en/...` = en (next-intl `localePrefix: "as-needed"`,
      `[locale]` segment, middleware/proxy). Keep the cookie only as the switcher's memory. `<html lang>` correct.
- [x] Shell: header (logo mark SVG from `logo.svg`, product name from ONE i18n key `brand.name` = "ClubMatch" until
      Truong names it, nav, VI/EN switch); narrow layout = native `popover` menu, wide = inline links,
      `aria-current="page"`. Footer: privacy, terms, contact, "Dự án nghiên cứu khoa học học sinh" line.
- [x] Tests (vitest): vi/en message files same keys (extend W0 test); every nav href resolves to an existing route.

### L2 — content pages (MILESTONE 1 after this lot)
- [x] Home `/`: hero (clay band, display headline, proposal-lines SVG drawn once on load, reduced-motion = static),
      then three audience sections (Trường / Học sinh và phụ huynh / Giám khảo) as DIFFERENT layouts, not an
      identical card grid; "how it works" in 4 numbered steps with the real phase names; CTA to `/demo`.
- [x] `/cach-hoat-dong` (en `/how-it-works`): register → challenge → allocation → result with reason; one example
      result block (DESIGN.md "Result Block" + lottery stub) using clearly labelled sample data.
- [x] `/hoi-dap` FAQ (native `<details>`; ≥ 10 questions from KIEN_TRUC §7, FA_DAA_VISION §5–§8: "xếp thật lòng có
      thiệt không", "bốc thăm thế nào", "huy chương là gì", "dữ liệu lưu ở đâu"...).
- [x] `/quyen-rieng-tu`, `/dieu-khoan`: DRAFT banner "Bản nháp, chưa có hiệu lực, chờ cố vấn pháp lý"; content
      from KIEN_TRUC §4, §8, §11 (data kept, Singapore, minors, deletion on request). `/lien-he`: email shown as text.
- [x] Metadata per page (title, description, Open Graph, `alternates.languages`), `sitemap.ts`, `robots.ts`.

### L3 — interactive demo `/demo` (TS mini engine + parity with Python)
- [x] `web/src/lib/demo/engine.ts`: pure functions, student-proposing deferred acceptance, clubs FREE (priority =
      lottery) and ONE SELECTIVE (priority = −score then lottery), capacities, no reserves, no medals. Input
      includes the lottery order (the demo does NOT reimplement crc32/STB). Output: final matching + an event log
      (propose / hold / reject) for animation.
- [x] Parity: `web/scripts/tao_mau_demo.py` builds 3 tiny scenarios (8–15 students, 3–4 clubs, 1 SELECTIVE),
      runs the REAL kiosk engine (`api.run_pipeline`, default config, no reserve groups, as W0's `chay()` does),
      writes `web/tests/fixtures/demo_*.json` (inputs, STB numbers, `match_results`). Vitest: engine(inputs +
      kiosk lottery) == kiosk matching, all 3. Pytest `tests/test_w1_mau_demo.py`: regenerating gives the same
      fixtures (they cannot drift from the kiosk).
- [x] UI: scenario picker (3 presets + "đổi điểm/đổi thứ tự"), stage with proposal lines (DESIGN.md motif),
      Step / Play / Reset, speed; event log as text list in sync (screen readers read the log, not the SVG);
      `aria-live="polite"` on the current step; reduced motion = no line animation, steps still work. Label
      permanently visible: "Minh hoạ, không phải động cơ thật".

### L4 — research page + polish (MILESTONE 2 after this lot)
- [x] `/nghien-cuu` (en `/research`): research question, mechanism (RB-DA + soft reserves + STB, citations:
      Gale–Shapley 1962, Abdulkadiroğlu & Sönmez 2003, Kominers & Sönmez 2016, Abdulkadiroğlu, Che & Yasuda 2015),
      properties stated as the literature states them. Sections "Kết quả" and "Nhận định" are EMPTY placeholders
      for Truong (academic integrity: conclusions are the student's). Any number shown is labelled "mô phỏng".
- [x] Quality pass: 360 px and 1280 px, 200 % zoom, keyboard-only walk, focus visible, contrast as DESIGN.md;
      `next build` page weight noted; no layout shift on hero.
- [ ] (dropped, optional) Optional: `opengraph-image` with the logo + headline; YouTube "cách hoạt động" slot hidden until a URL exists.
- [x] `CHANGELOG.md` (W1 (web)), `TIEN_DO.md` row, registry W1 state, Vietnamese summary here.

## Acceptance
`web.yml` + `tests.yml` green; demo parity 3/3; every page exists in vi and en; checker PASS at both milestones;
DESIGN.md Don'ts respected (no gradient text, no side-stripe borders, no identical card grids, no em dashes in copy).

## Decisions and gotchas
- No new libraries beyond W0's set. Animation = CSS + Web Animations API; no Framer Motion, no d3, no testing-library.
  Browser checks use the preinstalled Python Playwright (`tests/` style), not `@playwright/test`.
- Demo is a teaching toy: results must equal the kiosk on the fixtures, but it never produces real allocations.
- No real statistics in W1 (`public_stats` needs W2 data). Do not invent testimonials, school names or results.
- Copy: Vietnamese first, plain words for students/parents; research page may use precise terms. No em dashes.
- Product name unknown (KIEN_TRUC §12 Q4): one key `brand.name`; logo = existing `logo.svg`.
- W0 may still change (checker FIXes): before each lot `git fetch origin claude/w0-web-khung && git merge --no-edit FETCH_HEAD`.
  If W0 merges to main, merge `origin/main` instead. Never rebase or force-push.

MILESTONE 2 READY | base 87cda69 head 8fb7e5e | screenshots docs/ke_hoach/web/w1_anh/w1_l4_demo_360.png (+ w1_l2_home_360.png, w1_l2_home_1280.png)

## Decision made by coder
- Kiosk default config has `rules.wharton=True` (needs 100 points per student). The demo fixtures turn it OFF through the kiosk's own `cau_hinh_ws.ghi_cau_hinh` (no kiosk code touched), because the mini engine has no medals.

## Needs Truong
- [ ] Research question, "Kết quả" and "Nhận định" on `/nghien-cuu` (left empty by design, student-written).
- [ ] Product name and whether "ClubMatch" may appear publicly (Q4).
- [ ] Contact email to show on `/lien-he` (placeholder text until then).

## Current state
- L1, L2 done and pushed; web CI green. L1-L4 done; web gate green locally; CI green on 6feb567 (Tests rbda-kiosk after one re-run of a Chromium-install flake; Web green). Waiting on checker (MILESTONE 2).

MILESTONE 1 READY | base 54eaf86 head 87cda69 | screenshots docs/ke_hoach/web/w1_anh/w1_l2_home_360.png, w1_l2_home_1280.png

## Next steps
1. Truong starts the CHECKER (W1_GIAO_THUC.md §4) for MILESTONE 2.
2. Set `NEXT_PUBLIC_SITE_URL` on Vercel once the real address is known (sitemap, canonical and Open Graph use `https://clubmatch.vercel.app` until then).

## Session log (append only)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-10 | Opus | Plan L1–L4, protocol | size M, base W0 @ f1efe56 |
| 2026-12-10 | Sonnet | L1-L4 coded, pushed | demo parity 3/3; Wharton switched off via kiosk config for fixtures |

## Tóm tắt (tiếng Việt)
- Trang web công khai song ngữ đã xong: trang chủ, cách hoạt động, hỏi đáp (13 câu), nghiên cứu, riêng tư và điều khoản (bản nháp có biểu ngữ DRAFT), liên hệ.
- Ngôn ngữ nằm trong địa chỉ: `/` là tiếng Việt, `/en/...` là tiếng Anh; có sitemap, robots, metadata từng trang.
- Trang `/demo` chạy thuật toán từng bước, có nhật ký chữ cho trình đọc màn hình và tôn trọng giảm chuyển động.
- Bản mini TypeScript cho kết quả giống hệt động cơ thật của kiosk trên 3 tình huống (vitest và pytest cùng kiểm, tệp mẫu sinh từ `run_pipeline`).
- Trang nghiên cứu chỉ nêu cơ chế, tính chất theo tài liệu và tài liệu tham khảo; «Câu hỏi nghiên cứu», «Kết quả», «Nhận định» để trống cho Truong.
- Không sửa mã kiosk; `kiem_nhanh` 7/7. Một lưu ý: mặc định kiosk đang bật điểm quyết tâm, nên tệp mẫu tắt nó bằng cấu hình của chính kiosk.
- Truong cần: tên sản phẩm, email liên hệ, nội dung ba mục nghiên cứu, địa chỉ thật để đặt `NEXT_PUBLIC_SITE_URL`.
