# Branch handoff: claude/av1b4-cookie

## Feature / goal
AV1 (web security, OWASP ASVS 5.0): the cookie rows that waited for DN1. Repo is PUBLIC: general wording only.

## State
- Based on claude/ci1-mot-luot-ci (PR #210). Committed locally; the parent session asked: push only after #210 is on main.
- Done: the four code-sign-in cookies use `__Host-` names (old names read and cleared); privacy sentence updated; 3.3.1 is `dat`.
- Not done here: 3.7.2 (allow-list of outbound redirect hosts) is not a cookie row.
- Lot C: plan written in `docs/phien/AV1C_KE_HOACH.md`, waiting for the parent review; no code.

## Decisions
- Never push to the av1* branches that went into #210. Never merge.
