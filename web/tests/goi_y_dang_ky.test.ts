import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buoiCanDuPhong, canDuPhong, type DemCho } from "../src/lib/dang_ky/goi_y";
import { macDinh } from "../src/lib/hoc_ky/huy_chuong";
import { kiemTraNop, phieuRong, thanhPayload, type ClbDangKy, type NgayDangKy, type Phieu } from "../src/lib/hoc_ky/phieu_dang_ky";
import en from "../messages/en.json";
import vi from "../messages/vi.json";

const goc = new URL("../", import.meta.url).pathname;
const doc = (p: string) => readFileSync(join(goc, p), "utf-8");

const ngay: NgayDangKy[] = [{ id: "d1", label: "Thứ 2" }, { id: "d2", label: "Thứ 4" }];
const clb: ClbDangKy[] = [
  { id: "a", day_id: "d1", name: "A", description: "", type: "LIMITED" },
  { id: "b", day_id: "d1", name: "B", description: "", type: "SELECTIVE" },
  { id: "f", day_id: "d1", name: "F", description: "", type: "FREE" },
  { id: "c", day_id: "d2", name: "C", description: "", type: "LIMITED" },
];
const loaiCua = (id: string) => clb.find((c) => c.id === id)?.type ?? "LIMITED";
const dong: DemCho = { a: { chosen: 50, capacity: 30 }, b: { chosen: 41, capacity: 40 }, c: { chosen: 90, capacity: 20 } };
const phieu = (d1: string[], d2: string[] = []): Phieu => {
  const p = phieuRong(ngay);
  p.d1 = macDinh(d1, loaiCua);
  p.d2 = macDinh(d2, loaiCua);
  return p;
};

describe("canDuPhong", () => {
  it("mọi CLB đã chọn đều đông và không có Tự do -> true", () => {
    expect(canDuPhong(["a", "b"], loaiCua, dong)).toBe(true);
  });
  it("có Tự do, có CLB còn chỗ, chưa chọn gì, hoặc không biết số chỗ -> false", () => {
    expect(canDuPhong(["a", "f"], loaiCua, dong)).toBe(false);
    expect(canDuPhong(["a", "b"], loaiCua, { ...dong, b: { chosen: 40, capacity: 40 } })).toBe(false);
    expect(canDuPhong([], loaiCua, dong)).toBe(false);
    expect(canDuPhong(["a"], loaiCua, { a: { chosen: 99, capacity: null } })).toBe(false);
    expect(canDuPhong(["a"], loaiCua, {})).toBe(false);
  });
});

describe("buoiCanDuPhong", () => {
  it("chỉ nhắc buổi có CLB Tự do để chọn", () => {
    expect(buoiCanDuPhong(ngay, phieu(["a", "b"], ["c"]), clb, dong).map((d) => d.id)).toEqual(["d1"]);
    expect(buoiCanDuPhong(ngay, phieu(["a", "f"], ["c"]), clb, dong)).toEqual([]);
  });
});

describe("chỉ là lời khuyên", () => {
  it("payload gửi đi và kiểm tra nộp y hệt dù có cảnh báo hay không", () => {
    const p = phieu(["a", "b"], ["c"]);
    const truoc = JSON.stringify(thanhPayload(p, ngay));
    const loiTruoc = JSON.stringify(kiemTraNop(p, ngay));
    expect(buoiCanDuPhong(ngay, p, clb, dong).length).toBe(1);
    expect(JSON.stringify(thanhPayload(p, ngay))).toBe(truoc);
    expect(JSON.stringify(kiemTraNop(p, ngay))).toBe(loiTruoc);
    expect(JSON.stringify(p)).toBe(JSON.stringify(phieu(["a", "b"], ["c"])));
  });
  it("biểu mẫu chỉ hiện gợi ý: không có nút chặn nộp, lời gọi lưu không đổi", () => {
    const s = doc("src/components/dang_ky/DangKyForm.tsx");
    expect(s).toMatch(/buoiCanDuPhong\(ngay, phieu, clb, cho\)/);
    expect(s).not.toMatch(/disabled=\{[^}]*buoiCanDuPhong/);
    expect(s.match(/luuDangKy\(termId, thanhPayload\(phieu, ngay\), (true|false)\)/g)).toHaveLength(2);
    expect(s).toContain('href="/how-it-works"');
    expect(doc("src/lib/dang_ky/goi_y.ts")).not.toMatch(/luuDangKy|fetch\(|Rest/);
  });
  it("lời đủ vi/en, câu thật lòng là lời Truong đã duyệt (2026-12-24)", () => {
    expect(Object.keys(en.dangKy.goiY).sort()).toEqual(Object.keys(vi.dangKy.goiY).sort());
    expect(vi.dangKy.goiY.thatLong).toBe("Hãy xếp đúng thứ tự yêu thích thật. Để được một câu lạc bộ xét cao hơn, hãy đổi huy chương thay vì đổi thứ tự, vì đổi thứ tự có thể làm mất câu lạc bộ yêu thích hơn.");
  });
});
