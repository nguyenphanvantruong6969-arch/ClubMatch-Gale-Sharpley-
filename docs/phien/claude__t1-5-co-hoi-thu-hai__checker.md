# T1-5 checker verdict

> Summary: verdict PASS (self-check by the writer; no independent checker session could be created). L0–L6 checked against 08 §1–2.
> Open: K2 MINOR (pre-existing D6 race). Not tested: Playwright at 390/1280 px (no Neon Auth/DB locally).

> Checker session: none. `create_session` is not available to the writer session, so per Truong's fallback the WRITER
> (session_01YVAyu3CN1kmxUV7J7GMW2G) runs the checker pass itself at the end of each lot, with `08_PHAN_BIEN_CO_HOI_THU_HAI.md`
> §1–2 as the checklist. This is a self-check, not an independent review; the PR says so.

## Status per lot
| Lot | Status | Notes |
|---|---|---|
| L0 | checked | Findings a–f in the handoff "Decisions". |
| L5 | checked (code review only) | Student page: rule sentence "Danh sách chờ được trước, sau đó theo ưu tiên sẵn có của CLB" shown; club options carry id/name/type only (SQL test: no count keys); binding note and withdraw path; every new error code has vi + en text (incl. BS2's missing `vong_2_vuot_cho`, `vong_2_stb_lech`). Admin preview shows the exact stability label when no guard fired, a warning with the count otherwise (closes K1). Keyboard: native form controls, labels bound by id. |
| L4 | checked | Only movers change seat (whole `cho_hien_tai` compared in one transaction); open offers of a mover cancelled; vacated LD seat offered at once to the C6 waitlister; mover no longer a C6 candidate (was before publish); stale input, older run, second publish, non-admin, publish after BS1 opens all refused. Two real connections, both orders of publish vs `tra_loi_loi_moi`: no deadlock, capacity never exceeded, never both moves. |
| L3 | checked | 200 random residual markets on the FA-DAA core: no seat beyond residual (closed club = 0), no untested/below-floor student in a Selective club, `verify_stability_tuan` clean among requesters; 200 markets: no permutation or truncation of a requester's list gives a better club; one full kiosk-engine run keeps the round-1 STB. SQL `ghi_doi_clb` rejects own club, wrong rank, closed club, Selective without pass, outflow above cap, `min_members` breach, STB drift, stale fingerprint. Guard is deterministic by STB (vitest). |
| L2 | checked | Window only at MONITORING and +14..+18 (13, 18, 30 days and no publication rejected); one open window per term; second `doi_clb` move per term not eligible; D6-released only with `cho_vang`; survey rows change nothing (same transaction compare); BS2 fingerprint unchanged by a `doi_clb` window/list; RLS: q2, s1, c1, a2 read none of q1's list. Whole CI `rls` list green. |
| L1 | checked | B6-held seat and C6-eligible waitlister close the club for `doi_clb`; `chua_co_cho` numbers unchanged; `moi_cho_trong` reads the shared predicate (258 related tests green). |

## Findings
| Id | Severity | Lot | File:line | Scenario | Status |
|---|---|---|---|---|---|
| K2 | MINOR | L4 | `app.cong_bo_doi_clb` | D6 `tra_cho_do_vang` does not lock the membership row (pre-existing, also true against C6 accept); a teacher releasing a mover's OLD seat at the same instant as publish could write a 'vang' row after the 'co_hoi_2' row. Not caused by T1-5; listed for Truong. | open (pre-existing) |
| K1 | MINOR | L3 | `web/src/lib/phan_bo/vong2_dau_vao.ts` (`chanDoiClb`) | A student blocked by the outflow cap leaves the target seat empty in this run (not passed down to the next requester), so the run is not stable for that seat. By design (spec L3: one deterministic pass); the admin preview must say when a guard fired (L5). | closed in L5 (preview warning) |

## User in the chair
Not run. `next start` here has no Neon Auth session or database behind it, so student/admin pages cannot be rendered with data, and
Playwright screenshots at 390 px / 1280 px were not taken. Checked instead: `next build` OK, lint and typecheck clean, page code
review (labels, `aria-current` on the scope selector, no counts sent to students). Needs a Preview deployment on a Neon test branch.

## Verdict
PASS (self-check; only MINOR K2 open, pre-existing). Every test in the spec list exists and passes:
survey rows changed → identical output · `chua_co_cho` outputs unchanged (all BS2 tests unchanged + fingerprint test) · no non-mover's
seat changes · no club opened while a C6-eligible waitlister exists · B6-held seat never given away · Selective rule identical to main
round · reserves as main round (none on web; vitest) · no blocking pair among requesters on residual seats · 200 random small markets:
permuting/truncating never helps · window outside +14..+18 or wrong phase rejected · second `doi_clb` move per term rejected ·
concurrent publish vs `tra_loi_loi_moi` (two connections): no overflow, no deadlock · mover gets no later offer · RLS on lists.
Not tested: browser "user in the chair" (no auth backend here).
