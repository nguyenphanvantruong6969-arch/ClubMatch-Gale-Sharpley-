import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { GIAI_DOAN, type GiaiDoan } from "../src/lib/hoc_ky/giai_doan";
import { chonHocKyHienTai, congTienDo, coTienDo, viecTiepTheo } from "../src/lib/trang_chu_admin/viec_tiep";

const hk = (id: string, phase: GiaiDoan) => ({ id, name: id, phase });

describe("chonHocKyHienTai", () => {
  it("lấy học kỳ mới nhất chưa lưu trữ", () => {
    expect(chonHocKyHienTai([hk("a", "ARCHIVED"), hk("b", "OPEN"), hk("c", "SETUP")])?.id).toBe("b");
  });
  it("không có học kỳ hoặc tất cả đã lưu trữ thì null", () => {
    expect(chonHocKyHienTai([])).toBeNull();
    expect(chonHocKyHienTai([hk("a", "ARCHIVED")])).toBeNull();
  });
});

describe("congTienDo / coTienDo", () => {
  it("cộng các lớp", () => {
    expect(congTienDo([
      { da_nop: 3, nhap: 1, chua_bat_dau: 2, tong: 6 },
      { da_nop: 4, nhap: 0, chua_bat_dau: 0, tong: 4 },
    ])).toEqual({ nop: 7, nhap: 1, chua: 2, tong: 10 });
    expect(congTienDo([])).toEqual({ nop: 0, nhap: 0, chua: 0, tong: 0 });
  });
  it("chỉ đọc tiến độ từ OPEN trở đi", () => {
    expect(coTienDo("SETUP")).toBe(false);
    expect(coTienDo("PRECHECK")).toBe(false);
    expect(coTienDo("OPEN")).toBe(true);
    expect(coTienDo("ARCHIVED")).toBe(true);
  });
});

describe("viecTiepTheo", () => {
  it("thiếu điều kiện: nói số điều kiện và bước kế, dẫn tới trang học kỳ", () => {
    expect(viecTiepTheo({ phase: "SETUP", soThieu: 2, tienDo: null })).toEqual([
      { ma: "thieuDieuKien", tham: { giaiDoan: "PRECHECK", n: 2 }, den: "hocKy" },
    ]);
  });
  it("đủ điều kiện", () => {
    expect(viecTiepTheo({ phase: "PRECHECK", soThieu: 0, tienDo: null })).toEqual([
      { ma: "chuyenDuoc", tham: { giaiDoan: "OPEN" }, den: "hocKy" },
    ]);
  });
  it("không kiểm được", () => {
    expect(viecTiepTheo({ phase: "CLOSED", soThieu: null, tienDo: null })[0]).toEqual({ ma: "chuaKiemDuoc", tham: { giaiDoan: "DEMAND_REVIEW" }, den: "hocKy" });
  });
  it("OPEN: học sinh chưa nộp đứng trước, rồi tới điều kiện đóng cổng", () => {
    const v = viecTiepTheo({ phase: "OPEN", soThieu: 1, tienDo: { nop: 7, nhap: 1, chua: 2, tong: 10 } });
    expect(v.map((x) => x.ma)).toEqual(["conChuaNop", "thieuDieuKien"]);
    expect(v[0]).toEqual({ ma: "conChuaNop", tham: { n: 3, tong: 10 }, den: "tienDo" });
  });
  it("OPEN: nộp hết", () => {
    expect(viecTiepTheo({ phase: "OPEN", soThieu: 0, tienDo: { nop: 5, nhap: 0, chua: 0, tong: 5 } })[0].ma).toBe("daNopHet");
  });
  it("OPEN không có học sinh: không có dòng tiến độ", () => {
    expect(viecTiepTheo({ phase: "OPEN", soThieu: 0, tienDo: { nop: 0, nhap: 0, chua: 0, tong: 0 } }).map((x) => x.ma)).toEqual(["chuyenDuoc"]);
  });
  it("giai đoạn cuối: hết bước", () => {
    expect(viecTiepTheo({ phase: "ARCHIVED", soThieu: null, tienDo: null })).toEqual([{ ma: "hetBuoc", tham: {}, den: "hocKy" }]);
  });
  it("mọi giai đoạn đều có ít nhất một việc, và mọi mã đều có câu chữ ở vi và en", () => {
    for (const g of GIAI_DOAN) {
      for (const soThieu of [0, 2, null]) {
        const v = viecTiepTheo({ phase: g, soThieu, tienDo: { nop: 1, nhap: 0, chua: 1, tong: 2 } });
        expect(v.length, g).toBeGreaterThan(0);
        for (const x of v) {
          expect(vi.trangChuAdmin.viec[x.ma], x.ma).toBeTruthy();
          expect(en.trangChuAdmin.viec[x.ma], x.ma).toBeTruthy();
        }
      }
    }
  });
});

describe("trang chủ quản trị chỉ đọc", () => {
  const src = readFileSync(join(__dirname, "../src/app/[locale]/a/[org]/page.tsx"), "utf8");
  it("không gọi hàm ghi hay server action", () => {
    expect(src).not.toMatch(/chuyenGiaiDoan\b|chuyenGiaiDoanAction|nhacDangKy|"use server"|<form/);
  });
  it("có lối vào nhật ký thao tác", () => {
    expect(src).toContain("/nhat-ky");
  });
});
