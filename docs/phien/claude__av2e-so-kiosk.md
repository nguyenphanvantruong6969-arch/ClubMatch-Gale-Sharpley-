# Branch handoff: claude/av2e-so-kiosk

- Goal: ASVS 1.2.10 for every Excel file the kiosk code writes (the web export uses the same `so_nhap.py`).
- `so_nhap.giu_o_la_chu(cell)` is the one rule; a test fails when a new root module writes Excel without it.
- The ASVS row and the counts are updated in a later branch, to avoid conflicts with the open AV2 web branches.
