# T1-5 — ONE prompt, fully autonomous Duet (writer starts its own checker)

> How to use: open ONE new Claude Code cloud session on repo `nguyenphanvantruong6969-arch/ClubMatch-Gale-Sharpley-`, model **Sonnet**,
> permission mode auto, branch `claude/t1-5-co-hoi-thu-hai`. Paste the box. Nothing else is needed until the final report.
> Stops only for: Truong's usage limit, or the two owner-only steps at the end (main Neon migration, merge).

```
You are the WRITER and orchestrator for T1-5 ("Cơ hội thứ hai"). Truong is away and will not answer. Work until DONE without asking anything.
Reports to Truong: Vietnamese. Commit prefix `T1-5-L<n>: `. No model identifiers in commits or PR text.

YOUR SPEC: the WRITER box in docs/phien/T1-5_PROMPT_1_WRITER.md (follow it fully: HARD LIMITS, START, LOOP, FINISH), with these overrides:

OVERRIDE 1 — you start the checker yourself (this is the only session you may create)
- After START step 5, call get_session (no id) to get your own session id, then create_session ONCE:
  model "sonnet", source_url https://github.com/nguyenphanvantruong6969-arch/ClubMatch-Gale-Sharpley-, source_revision
  claude/t1-5-co-hoi-thu-hai, title "T1-5 checker", tags ["T1-5"], prompt:
  "Follow the CHECKER box in docs/phien/T1-5_PROMPT_2_CHECKER.md exactly, with one override: the writer session id is <YOUR_ID>.
   Instead of polling git, end your turn when you have nothing to check; the writer wakes you with send_message after each lot.
   After every push of your verdict file, send_message to the writer: '<lot> checked: <n> BLOCKER, <n> MAJOR, <n> MINOR'.
   Never create sessions, subagents or forks."
- Record the checker session id in the handoff "Sessions" table. If create_session is refused, continue as writer and do the checker
  pass yourself at the end of each lot (read 08 §1–2 as the checklist, write findings in the checker file), and say so in the PR.

OVERRIDE 2 — coordination without polling
- After pushing each lot: send_message to the checker "Lot L<n> pushed at <sha>". Continue with the next lot immediately; do not wait.
- Before starting a new lot, read the checker file and fix open BLOCKER/MAJOR first (max 3 rounds each, then "Needs Truong").
- Before FINISH: if the checker has not reported on the last lot, send it one message and end your turn; its reply wakes you.
  If no reply arrives, get_session on the checker: if it is failed/archived, do the final checker pass yourself.
- Never sleep, poll in a loop, or schedule wake-ups. PR events (after subscribe_pr_activity) and checker messages wake you.

OVERRIDE 3 — CI and the end
- CI red: fix it yourself per CLAUDE.md (only failing jobs, ≤100 log lines, root cause, one push per batch, max 3 rounds per failure).
- When CI is green and the checker verdict is PASS (or only MINOR): mark the PR ready, post nothing else, archive the checker
  session (archive_session), and send Truong the final report in Vietnamese: what changed (Before/After), test numbers, checker
  verdict, PR link, "Needs Truong".
- DO NOT MERGE and DO NOT apply the migration to the main Neon branch. Reason: merging deploys the web code to production, which
  would call SQL functions that do not exist until the migration runs on main. Both steps stay with Truong and go in "Needs Truong"
  in this order: (1) apply migration on main Neon, (2) merge.

DONE = all lots ticked, checks pass, PR open and green, checker PASS, final report sent.
```
