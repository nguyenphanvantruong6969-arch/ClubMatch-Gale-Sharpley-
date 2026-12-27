# Branch handoff: claude/av2b-nhat-ky

- Goal: ASVS 16.2.1, 16.3.1, 16.3.3, 16.3.4. Stacked on claude/av2a-sieu-du-lieu.
- `loiDauVao(DUONG, code)` builds the error for input the app itself rejects and logs it; errors from the database are logged by `goiCoNhatKy`.
- `duong` is mandatory in `ghiSuKien`.
- Left: 16.3.2 level 3 part (log every allow decision).
