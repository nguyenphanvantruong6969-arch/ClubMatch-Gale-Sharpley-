# Branch handoff: claude/nf2-thong-bao-clb

> Purpose: a fresh session reads CLAUDE.md, then THIS file, and can continue without the old chat.
> Language: English. Cap: 150 lines. Rewrite "Current state"; only APPEND to "Session log".

## Feature / goal
NF2 (wave 1 of the "new-features" research, Truong approved 2026-12-21): one-way club notices. Club staff or school admin
posts a short notice; every student currently holding a seat in the club gets an in-app notification; the poster sees how
many have seen it. Copied from BAND notices / ParentSquare posts, without chat, comments or attachments.
Stacked on claude/nf1-doi-cho-tay (PR #134) to avoid CHANGELOG / messages conflicts.

## Plan
- [x] Migration `20261221110000_nf2_thong_bao_clb.sql`
- [x] SQL tests `tests/test_nf2_thong_bao_clb.py` (+ CI `rls` list)
- [x] Teacher pages, student section on result page, notification kind
- [ ] CI green, Truong reviews

## Current state
Code complete; PR open for review (base = NF1 branch).

## Decisions / defaults
- Recipients = students holding a seat now (`app.cho_hien_tai`); parents are not notified.
- Limit 10 notices per club per 24 hours; delete removes the notice and its bell items.
- Opening the result page marks shown notices as seen.
- Admin page under the term (view, post, delete any notice); teacher portal for club staff.
- Recipients are fixed at posting time (`club_notice_recipient`); late joiners do not see older notices.

## Session log
- 2026-12-21: branch created from claude/nf1-doi-cho-tay, item built and tested locally.
- 2026-12-21: checker FAIL (admin could not delete in the UI) -> admin pages + xoa_duoc; recipients table; limit counted in audit_log; lock after auth check; CRLF; org check; notification index.
