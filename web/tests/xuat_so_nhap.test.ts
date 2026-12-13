import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dungBanMau, type DauVaoXuat } from "../src/lib/hoc_ky/xuat_so_nhap";

const doc = (t: string) => JSON.parse(readFileSync(new URL(`./fixtures/${t}`, import.meta.url), "utf-8"));
const dauVao = doc("dang_ky_mau.dau_vao.json") as DauVaoXuat;
const mong = doc("dang_ky_mau.json");

describe("dựng JSON đăng ký dinhDang 1", () => {
  it("trùng từng khoá với tệp mẫu mà test parity Python dùng", () => {
    expect(dungBanMau(dauVao)).toEqual(mong);
  });

  it("không phụ thuộc thứ tự nhập vào của CLB và học sinh", () => {
    const xao: DauVaoXuat = { ...dauVao, clubs: [...dauVao.clubs].reverse(), students: [...dauVao.students].reverse() };
    expect(dungBanMau(xao)).toEqual(mong);
  });

  it("CLB Tự do không có chỉ tiêu; Tuyển chọn có điểm sàn; loại bằng tên tiếng Việt", () => {
    const r = dungBanMau(dauVao);
    const tuDo = r.clb.find((c) => c.loai === "Tự do")!;
    expect(tuDo.chiTieu).toBeNull();
    expect(r.clb.find((c) => c.loai === "Tuyển chọn")!.diemSan).toBe(5);
    expect(new Set(r.clb.map((c) => c.loai))).toEqual(new Set(["Tự do", "Giới hạn", "Tuyển chọn"]));
  });

  it("có huy chương đã chỉnh tay và đủ ba tên Vàng/Bạc/Đồng", () => {
    const ten = new Set(mong.hocSinh.flatMap((s: { nv: { huyChuong: string | null }[] }) => s.nv.map((n) => n.huyChuong)));
    expect([...ten].filter(Boolean).sort()).toEqual(["Bạc", "Vàng", "Đồng"]);
  });

  it("điểm chỉ ghi khi có thi; không tick thi thì điểm trống", () => {
    const s = structuredClone(dauVao);
    const p = s.students[0].preferences[0];
    p.takesChallenge = false;
    p.score = 9;
    const r = dungBanMau(s);
    const hs = r.hocSinh.find((h) => h.ma === s.students[0].code)!;
    expect(hs.nv.every((n) => n.thi || n.diem === null)).toBe(true);
  });

  it("không ghi xlsx trong TypeScript: không import thư viện bảng tính, không có trong package.json", () => {
    const nguon = readFileSync(new URL("../src/lib/hoc_ky/xuat_so_nhap.ts", import.meta.url), "utf-8");
    expect(nguon).not.toMatch(/^\s*import .*(xlsx|exceljs|sheetjs)/im);
    const pkg = readFileSync(new URL("../package.json", import.meta.url), "utf-8");
    expect(pkg).not.toMatch(/"(xlsx|exceljs|sheetjs)"/i);
  });
});
