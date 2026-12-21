# BS5 — Needs Truong: bài test bảo vệ "không có service worker"

`web/tests/ung_dung_cai_dat.test.ts` (nhóm «không có chế độ ngoại tuyến», 2 test) khẳng định không có tệp `sw*` trong
`web/public`, `web/src/app` và không có `serviceWorker.register` trong `web/src`. Nó mã hoá phạm vi nửa đầu F6/D3.
BS5 (yêu cầu của Truong 2026-12-15) cần đúng điều nó cấm. CLAUDE.md: không nới test bảo vệ → mục bị chặn, hỏi Truong.
Hậu quả hiện tại: 2 test đó ĐỎ trên nhánh `claude/bs5-mat-mang` (744/746 xanh); mọi test khác xanh.

## Đề xuất (Truong duyệt rồi áp dụng; thay cả nhóm `describe("không có chế độ ngoại tuyến"…)`)
Siết chặt hơn, không bỏ bảo vệ: chỉ cho phép ĐÚNG `public/sw.js` + `public/sw-quy-tac.js`, không `sw*` trong `src/app`,
và chỉ `src/components/DangKyOffline.tsx` được gọi `serviceWorker.register`.

```ts
describe("chế độ ngoại tuyến: phạm vi hẹp (BS5)", () => {
  it("chỉ có sw.js và sw-quy-tac.js trong public; không có trong src/app", () => {
    expect(readdirSync(join(WEB, "public")).filter((t) => /^(sw|service-?worker|workbox)/i.test(t)).sort()).toEqual(["sw-quy-tac.js", "sw.js"]);
    expect(readdirSync(join(WEB, "src/app")).filter((t) => /^(sw|service-?worker|workbox)/i.test(t))).toEqual([]);
  });
  it("chỉ DangKyOffline.tsx được đăng ký service worker", () => {
    const quet = (d: string): string[] =>
      readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? quet(join(d, e.name)) : /\.(tsx?|jsx?)$/.test(e.name) ? [join(d, e.name)] : []));
    const dangKy = quet(join(WEB, "src")).filter((f) => /serviceWorker\s*\.\s*register/.test(readFileSync(f, "utf8")));
    expect(dangKy.map((f) => f.split("/").pop())).toEqual(["DangKyOffline.tsx"]);
  });
});
```
Nếu Truong KHÔNG muốn service worker: bỏ commit `BS5 L1` (`git revert`), đóng PR.

> Truong đã duyệt áp dụng đề xuất này (2026-12-15); đã áp dụng ở commit sau commit BS5 L1.
