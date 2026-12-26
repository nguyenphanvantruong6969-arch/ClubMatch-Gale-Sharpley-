# SP2: spacing and forms. Protocol for ONE Sonnet session

Truong, 2026-12-26 (two pictures of `/register-school`): grey italic example text in empty fields; mask sensitive codes; text sticks out of its box («phổ biến ở cả web»); wasted space on the right, the button could go
there, away from accidental presses, with a confirmation; at least ten spacing laws from GitHub, Apple, Facebook; then a plan.
Size M, no migration, no new package. Rules: `_GIAO_THUC_GON.md`, `DESIGN.md` sections 7 and 8, above all the spacing laws S1 to S12 (new).
Pictures: `sp2_anh/truoc_1280.png`, `sp2_anh/sau_1280.png`, `sp2_anh/sau_xac_nhan_1280.png` (prototype drawn over the real page; not product code).

## 1. Measured on 2026-12-26 (159 Vietnamese scenes of `web/scripts/soi`, 1280 px, simulated data)
| Finding | Number | Cause |
|---|---|---|
| Text touches the edge of a lifted row | 236 rows on 33 scenes | `motion.css`: `.notice-item:hover` has a shadow, but the row has no side padding (S4) |
| Page uses little width | median 0.64 of the content width; 71 scenes under 0.6 | Often a capped form or list with nothing beside it. Many are short pages, which is allowed (rule 15): a list to look at, not 71 errors |
| Number field 640 px wide | `register-school`, `c_home_thietlap`, `c_tt_cham`, `c_tt_tao` | No width by type (S8) |
| Empty text field without an example | 20 scenes, some of them fields that need none | Never decided |
| `register-school` | page body 1,176 px, button ends at 1,168 px | Prototype: 973 px, button in view at the top |

Two more, read from the code: a server error on `register-school` redirects, so everything typed is lost (against L19). The page shows six fields in one group (L6 allows five).

## 2. Layout choice for a long form
| Option | For | Against |
|---|---|---|
| A. Keep one column, button under the last field | GOV.UK and Meta default | Right third empty; button below the screen |
| B. Narrow the sheet to the form | No empty area; simplest | Refusal and summary still push the form down |
| **C. Form left, action and status right (chosen)** | Uses the space for real content; button always in view and away from the fields; same `.hai-cot` as other pages | Button is far from the last field, so it must be sticky; order on phones needs care |

Distance alone does not stop a wrong press; the check step does. Use C only when there is real content for the right side (S7), otherwise B.

## 3. Lots (one PR each, in this order)
**A. Everywhere, small (must ship).**
1. `motion.css`: remove the shadow and the `translate` transition of `.notice-item`; rows that are links keep their underline and press reaction. This is item 6 of PM4 section 3, done early: tick it there.
2. Check the other things that show an edge on hover or when selected (`.result-block`, `.tile`, `.phase-step`, `tr`): padding at least `--s-sm`, or no edge.
3. `.form-grid` gap `--s-sm` to `--s-md`. New `.o-ngan` (8rem) and `.o-vua` (22rem) for field widths. One `::placeholder` rule: italic, `--text-2`, opacity 1 (replaces the one of `.demo-score`).
4. Test `web/tests/sp2_khoang_cach.test.ts`: no shadow on a hovered row without padding; the placeholder rule exists once. Add its contrast pair in light and dark to `px2_che_do_toi.test.ts` if missing.

**B. `/register-school` (must ship).** As in the pictures:
1. Two groups: Thông tin trường (tên, đường dẫn, tỉnh, số học sinh) and Người gửi đơn (chức vụ, ghi chú). Examples as in the picture; keep both hints, but the address example moves into the field.
2. From 64rem: form in `.cot-chinh`, sticky right column with the action, then earlier applications. **On phones a refused application and its reason come before the form** (S12; the prototype got this wrong), and the action comes last.
   The pending state (`sp2_dk_truong_cho`) has no form: keep one column, sheet narrowed (option B).
3. «Kiểm tra đơn» runs the browser's own validation, then the right column shows what was typed, the line «Đơn được gửi tới ClubMatch. Có thể rút đơn khi đơn chưa được duyệt.», «Gửi đơn» and the text action «Sửa lại».
   Not a dialog (DESIGN section 6). Focus moves to the summary heading, and back to the first field on «Sửa lại». Editing a field closes the summary. Fields stay on the page, so nothing is typed twice.
   An empty address shows the one that will be made (`goiYSlug`). The summary sits in room that does not move the form.
4. Without scripts the button is «Gửi đơn» and sends in one step, as today. `NutGui` stays on the real submit.
5. A server error keeps the typed values: `useActionState` in a client form, as in `SignInForm.tsx`. The success redirect stays.

**C. Other forms (must ship).** Examples and widths for the scenes with empty fields: `a_hk_setup_rong`, `b_thoa_thuan`, `c_home_thietlap`, `c_sk_trong`, `c_tb_clb_trong`, `c_tt_soan_trong`, `c_tt_tao`, `c_tt_cham`, `dang_nhap`, `ph_trong`, `nn_trong`,
`dd_mo_bao_nghi`. An example starts with «Ví dụ:» and is plainly invented.
**No example** in: the word typed to confirm a deletion (`b_xoa*`), reasons and survey answers (it would steer the answer), one-time codes, anything prefilled.
Then look at the 71 scenes under 0.6: list which get C, which get B, which stay. At most eight pages change in this lot; the rest go in the branch file.

**D. Sensitive codes (must ship, last).** The web has no password: sign-in is Google, an email code, or a personal code.
| Value | Now | Change |
|---|---|---|
| Personal code (`/vao`, `VaoForm.tsx`) | Always readable | Readable while typing, because it is copied from paper and typing blind causes errors; once complete and the field is left, it is masked. Button «Hiện mã» / «Ẩn mã» beside the label |
| Email code (six digits) | Readable | None: one use, and masking only adds errors |
| Invite code and QR (members page) | Inside a closed row | None: made to be shown and printed |

Mask with `type="password"` and `autocomplete="off"`; the width and height of the field do not change (section 7). The reveal button works by keyboard and names its state. Without scripts the field stays readable. `kiem_ma`
results stay in words. The code is never written to the address, a log or an analytics event: check, do not assume.
Sources: [Apple, secure fields](https://developer.apple.com/design/human-interface-guidelines/entering-data), [GOV.UK password input](https://design-system.service.gov.uk/components/password-input/) (hidden, with a show button), [NN/g](https://www.nngroup.com/articles/stop-password-masking/) (masking causes typing errors).

## 4. Confirmation, where and where not
A check step belongs to actions that are rare and reach other people: sending a school application, publishing, sending to a class, deleting. Not to saving, filtering, attendance or ranking: [NN/g](https://www.nngroup.com/articles/confirmation-dialog/) warns that
routine confirmations stop being read. Deletions already ask (`XoaCoXacNhan.tsx`). No others are added in SP2.

## 5. Done
Per PR: `scripts/soi` before and after (360 and 1280, light and dark, VI and EN), `kiem-dung-yen.mjs`, `kiem-phan-ung.mjs`, `kiem-trang-cong.mjs`, web checks of CLAUDE.md, `CHANGELOG.md`, `TIEN_DO.md`, at most 3 pictures,
one checker subagent after B and after D. New sentences in both languages are listed in the PR. Delete the fixed lines under "Known gaps" in `DESIGN.md`. Merge on green (Truong, 2026-12-23).
PM4 (depth) comes after SP2: both edit `motion.css`.
