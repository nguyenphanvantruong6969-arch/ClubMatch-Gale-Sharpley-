# T1-5 checker verdict

> Checker session: none. `create_session` is not available to the writer session, so per Truong's fallback the WRITER
> (session_01YVAyu3CN1kmxUV7J7GMW2G) runs the checker pass itself at the end of each lot, with `08_PHAN_BIEN_CO_HOI_THU_HAI.md`
> §1–2 as the checklist. This is a self-check, not an independent review; the PR says so.

## Status per lot
| Lot | Status | Notes |
|---|---|---|
| L0 | checked | Findings a–f in the handoff "Decisions". |
| L3 | checked | 200 random residual markets on the FA-DAA core: no seat beyond residual (closed club = 0), no untested/below-floor student in a Selective club, `verify_stability_tuan` clean among requesters; 200 markets: no permutation or truncation of a requester's list gives a better club; one full kiosk-engine run keeps the round-1 STB. SQL `ghi_doi_clb` rejects own club, wrong rank, closed club, Selective without pass, outflow above cap, `min_members` breach, STB drift, stale fingerprint. Guard is deterministic by STB (vitest). |
| L2 | checked | Window only at MONITORING and +14..+18 (13, 18, 30 days and no publication rejected); one open window per term; second `doi_clb` move per term not eligible; D6-released only with `cho_vang`; survey rows change nothing (same transaction compare); BS2 fingerprint unchanged by a `doi_clb` window/list; RLS: q2, s1, c1, a2 read none of q1's list. Whole CI `rls` list green. |
| L1 | checked | B6-held seat and C6-eligible waitlister close the club for `doi_clb`; `chua_co_cho` numbers unchanged; `moi_cho_trong` reads the shared predicate (258 related tests green). |

## Findings
| Id | Severity | Lot | File:line | Scenario | Status |
|---|---|---|---|---|---|
| K1 | MINOR | L3 | `web/src/lib/phan_bo/vong2_dau_vao.ts` (`chanDoiClb`) | A student blocked by the outflow cap leaves the target seat empty in this run (not passed down to the next requester), so the run is not stable for that seat. By design (spec L3: one deterministic pass); the admin preview must say when a guard fired (L5). | open until L5 shows it |

## User in the chair
(from L5)

## Verdict
In progress.
