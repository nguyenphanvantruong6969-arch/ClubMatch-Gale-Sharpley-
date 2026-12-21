# Branch handoff: claude/nf1-doi-cho-tay

> Purpose: a fresh session reads CLAUDE.md, then THIS file, and can continue without the old chat.
> Language: English. Cap: 150 lines. Rewrite "Current state"; only APPEND to "Session log".

## Feature / goal
NF1 (wave 1 of the "new-features" research, Truong approved 2026-12-21): school admin moves one student to another
club (or removes the seat) after publication, with a required reason, optionally linked to a C4 data report.
Copied from Applicaa Options / Tes Edval manual allocation. Reason is admin-only (table `manual_move`).

## Plan
- [x] Migration `20261221100000_nf1_doi_cho_tay.sql` (`admin_doi`, `manual_move`, `doi_cho_tay`, `doi_cho_tay_du_lieu`)
- [x] SQL tests `tests/test_nf1_doi_cho_tay.py` (+ CI `rls` list)
- [x] Admin page `doi-cho`, links from phan-bo and khieu-nai, student history label, notification kind
- [x] CHANGELOG, TIEN_DO
- [ ] CI green, Truong reviews

## Current state
Code complete; PR open for review. Migration not applied anywhere but local Postgres 16.

## Decisions / defaults
- Reason 10..500 chars, admin-only; student notification carries club and session only.
- Over capacity only with an explicit tick, recorded in `manual_move.vuot_suc_chua` and audit.
- Open offers of the student for that session are cancelled; freed seats re-offered via `moi_cho_trong`.
- Constraint includes `co_hoi_2` (T1-5, PR #131) so either merge order works; re-running this migration is safe.

## Session log
- 2026-12-21: branch created from main e9744aa, item built and tested locally.
- 2026-12-21: checker subagent FAIL (flash URL double '?', ok keys missing) -> fixed; appeal must match day and be dang_xem/chap_nhan; seat count on page = engine count; new error hs_khong_hop_le. Kept by design: cancelled offers are final (unique membership+club), re-offer after removal like tra_cho_do_vang.
