# Branch handoff: claude/av2c-dang-nhap-lai

- Goal: ASVS 7.4.3 (settled), 7.5.1 and 7.5.3 (partly: the web server asks, the sign-in service and the Data API do not when called directly).
- `chanPhienCu(DUONG, minutes)` returns the error to show, or null. Call it after the sign-in check and before the first write.
- New sensitive action: add it to the list in `docs/bao_mat/PHAN_QUYEN.md` and to `THAO_TAC` in `web/tests/av2c_dang_nhap_lai.test.ts`.
- `cm_goi_y_gan` now has three values: `1`, `cho`, `xong`.
- Needs Truong: approve the new wording and the change to signing in.
