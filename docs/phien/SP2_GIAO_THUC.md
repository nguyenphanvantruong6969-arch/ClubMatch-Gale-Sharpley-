# SP2: spacing and forms. Protocol for ONE Sonnet session (version 2)

Truong, 2026-12-26 (two pictures of `/register-school`): grey italic example in empty fields; mask sensitive codes; text sticks out of its box ("phổ biến ở cả web"); the empty right side is wasteful, move the button there away
from accidental presses and confirm first; at least ten spacing laws (done: S1 to S12, `DESIGN.md` section 8); then this plan.
Size M, no migration, no new package. Rules: `_GIAO_THUC_GON.md`, `DESIGN.md` sections 7 and 8. Words, examples, page verdicts: `SP2_PHU_LUC.md`. Pictures (prototype, simulated data): `sp2_anh/`.

## 1. His request, and where it is answered
| He said | Answer | Lot | Finished when |
|---|---|---|---|
| Example text, grey, italic | One `::placeholder` rule, examples field by field | A, C | Every field in appendix B has its example; labels and hints stay |
| Mask what is sensitive | Personal code hides once typed, "Hiện mã" shows it | D | Test D1 to D4 |
| Text sticks out, everywhere | Rows stop lifting (236 rows, 33 scenes, one CSS cause) | A | Test A1: 0 rows |
| Wasted space on the right | Action and summary move there | B | "Kiểm tra đơn" ends at 290px, was 1,168px |
| Button away from wrong presses, confirm first | Check step beside the form; second button is never where the first was | B | Test B1, B2 |

## 2. What version 1 got wrong (checked 2026-12-26; do not go back)
| Version 1 | Fact | Now |
|---|---|---|
| "Có thể rút đơn" presented as harmless | `dang_ky_truong` allows 3 applications in 30 days and counts withdrawn and refused ones | Say how many are left; withdrawing asks first |
| New class `.o-ngan` for a narrow field | Exists (`globals.css:614`), lays out rows in `DsSuKien.tsx`, `CauHoiForm.tsx` | New names `.be-so` (8rem), `.be-vua` (22rem) |
| Mask with `type="password"` | Browsers offer to save it even with `autocomplete="off"` ([MDN](https://developer.mozilla.org/en-US/docs/Web/Security/Practical_implementation_guides/Turning_off_form_autocompletion)): a shared school computer would keep a student's code | `-webkit-text-security: disc` on a text field |
| Sticky column at 1rem | Hidden under the 4rem sticky header | `calc(var(--header-h) + var(--s-md))` |
| Summary with label above value | With long values "Gửi đơn" ended at 907px on an 800px screen | Label beside value, two lines at most: 624px |
| Refusal in the side column | On phones it fell to the bottom | A notice above the form, on every width |
| "71 pages use little width" | That counts the typical line. Only 24 pages leave the right side empty at every height, 22 of them fit one screen | Verdicts are done: appendix C |
| Pending page: narrower sheet | Sheets that change width from page to page jump | Same sheet, one column |

Tested and dropped: a real italic font (33 KB more; the browser's slant reads the same in Vietnamese), and less space under page titles in one rule (no effect: the sum was already removed there).

## 3. Lots (one PR each, in this order; A, B, D must ship, C is optional after its first line)
**A. Everywhere, small.** 1. `motion.css:34-35`: drop `.notice-item` from the transition and delete its hover shadow (PM4 item 6 in `PM34_GIAO_THUC.md`: tick it). A row that is a link keeps underline and press reaction.
2. `.form-grid` gap `--s-sm` to `--s-md`. 3. `.be-so`, `.be-vua` as `max-inline-size`. 4. One `::placeholder` rule in `globals.css`: italic, `--text-2`, opacity 1; the one of `.demo-score` keeps only its size.
*Tests* `web/tests/sp2_khoang_cach.test.ts`: **A1** no hover shadow on `.notice-item`, `.list-row`, `.term-item`, `.club-row`, `.invite-card`; **A2** placeholder color and slant are set once; **A3** `.o-ngan` unchanged.

**B. `/register-school`.** New client part `web/src/components/truong/DonTruongForm.tsx`; the page keeps reading data. As in `sau_1280.png`, `sau_xac_nhan_1280.png`, `sau_360.png`.
1. **One `<form>` wraps both columns** (`form.hai-cot`), or `NutGui` loses its waiting state. Left: two `fieldset`, Thông tin trường (tên, đường dẫn, tỉnh, số học sinh) and Người gửi đơn (chức vụ, ghi chú). Right, sticky from 64rem: action.
2. Step one, `onSubmit`: browser validation has passed, so `preventDefault()` and show the summary. **The Enter key goes the same way.** Focus the summary heading; bring both buttons into view.
   Step two submits. The new button must not appear under the pointer: a double click sends nothing. Editing any field, or "Sửa lại", returns to step one ("Sửa lại" focuses the first field).
3. An empty address shows the one that will be made (`goiYSlug`). If that is empty too, step one stops at the field with the existing `slug_sai` sentence.
4. Left to send = 3 minus applications of the last 30 days, all states, from `docDonCuaToi` (already read; it returns all). At 0: no form, only the date when the next can be sent. A test reads 3 and 30 from the migration file, so code and SQL cannot drift.
5. Latest application refused: notice with the reason above the form, first child of `form.hai-cot`. **Same box as the sheet** (Truong, 2026-12-26, on the third picture: the grey box was indented, so the two boxes did not line up):
   from 64rem it takes the sheet's left and right edge (`margin-inline-start: calc(-1 * var(--s-md))`, padding `--s-md`, no border), so page title, reason, group headings and labels share one left line. It sits in row 1 of the left column, the sheet in row 2,
   and the side column spans both rows and starts beside the notice (same grid as `.cot-duoi`). Class `.bao-don`; on phones it is an ordinary notice. Older ones: closed row under the form. Pending: one column, and "Rút đơn" asks first with `hoc_ky/XoaCoXacNhan.tsx`.
6. A server error keeps what was typed: `useActionState` returns the values, fields take them as `defaultValue` (React clears uncontrolled fields after an action). `slug_sai`, `slug_da_dung` show at the address field, the others above the buttons. Success redirects as today.
7. Before scripts run, the button reads "Gửi đơn" and sends in one step, as today. Known limit: an expired session still goes to sign-in and loses the text.
8. **No exclamation mark in front of a message** (Truong, 2026-12-26, on the sign-in page; applies to every announcement and instruction on the web). The only source is `globals.css`, `.field-error::before { content: "! " }`: delete that rule.
   It covers all uses of `.field-error`. Put no icon in its place: the sentence says what is wrong, and `--danger`, weight 600 and the red field border stay. The first and second line of the message then start on the field's left edge (check the sign-in page). Text that schools write themselves is not altered.
*Tests* `web/tests/sp2_don_truong.test.ts`: **B1** first submit and Enter do not call the action; **B2** double click: 0 sent; **B3** each error code keeps six values; **B4** 0, 1, 3 used, day 30 and 31; **B5** refusal is before the first field in the DOM; **B6** 3 and 30 equal the migration; **B7** (Chromium, 1280px) notice and sheet have equal left and right edges, and title, reason, legend and label start within 1px. **B8** no `content` in any CSS file under `web/src`, and no sentence in `messages/vi.json` or `en.json`, holds "!" (no sentence does today).
In Chromium, longest allowed values, 1280x800, 1024x700, 360x740: both buttons visible after step one, no sideways scroll. The prototype passes all three.

**C. Other forms.** First line: examples and widths of appendix B, and the notices of appendix C that are indented 16px from the sheet. Then, if budget remains, the changes in the table of appendix C. Nothing else.

**D. Personal code** (`VaoForm.tsx` only). Readable while typing, because it is copied from paper. When the code is valid **and** the field loses focus, it is masked; focusing it again does not unmask. Button "Hiện mã" / "Ẩn mã" right of the label, `type="button"`, `aria-pressed` not used (the words change).
A code from the QR link is masked at once. A wrong code comes back readable, so it can be corrected. Without support for the property the field stays readable. Email code, invite code and `Mã học sinh` stay readable: one use, made to be shown, and not a secret.
*Tests* `web/tests/sp2_ma_che.test.ts`: **D1** field type is never `password`; **D2** masked only when valid and left; **D3** button changes words and state; **D4** no analytics call or address holds the code. Same size masked and readable (checked in the prototype).

**Quotation marks** (Truong, 2026-12-26): no French ones (U+00AB, U+00BB) in anything new, on screen, in documents, commits or messages. Use straight double quotes, or bold for the name of a button. Old text is not swept in SP2.

## 4. Where a check step belongs
Only where an action is rare, reaches other people **and** is costly to undo: this application (one of three), withdrawing it, publishing, deleting. Not for saving, filtering, attendance or ranking: routine confirmations stop being read ([NN/g](https://www.nngroup.com/articles/confirmation-dialog/)).
Pattern: [GOV.UK, check answers](https://design-system.service.gov.uk/patterns/check-answers/). Placement beside the form is a choice made here, not a GOV.UK rule.

## 5. Risks
| Risk | Seen by | Way back |
|---|---|---|
| Lot A changes every page | `scripts/soi` before and after, 360 and 1280, light and dark | Revert one CSS commit |
| Teachers cannot send (B) | B1 to B3, then one real application on the Vercel preview | Revert B; the server action keeps its field names, nothing in the database changed |
| Students cannot read their code (D) | D2, D3 | Revert D alone |
| Clash with PM4 (`motion.css`) | SP2 merges first | |

## 6. Done
Per PR: `scripts/soi`, `kiem-dung-yen.mjs`, `kiem-phan-ung.mjs`, `kiem-trang-cong.mjs`, web checks of `CLAUDE.md`, `CHANGELOG.md`, `TIEN_DO.md`, at most 3 pictures. One checker after B and after D. Delete the fixed lines under "Known gaps" in `DESIGN.md`. Merge on green (Truong, 2026-12-23).
