import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import vi from "../messages/vi.json";
import en from "../messages/en.json";
import { kiemTraGui, MO_SAU_NGAY, MO_TRONG_NGAY, phanTramKhaoSat, trangThaiCuaSo, TOI_THIEU } from "../src/lib/phan_bo/khao_sat";
import { mucKhaoSat } from "../src/lib/viec_can_lam/khao_sat";
import { LOAI_BIET } from "../src/lib/thong_bao/du_lieu";

const NGAY = 86_400_000;
const CB = "2026-01-01T00:00:00Z";
const t0 = Date.parse(CB);

describe("BS1 cửa sổ", () => {
  it("hằng số khớp migration SQL", () => {
    const sql = readFileSync(join(__dirname, "..", "neon", "migrations", "20261215100000_bs1_khao_sat_tuan3.sql"), "utf8");
    expect(sql).toContain(`interval '${MO_SAU_NGAY} days'`);
    expect(sql).toContain(`interval '${MO_TRONG_NGAY} days'`);
    expect(sql).toContain(`n >= ${TOI_THIEU}`);
  });
  it("trạng thái theo thời gian và giai đoạn", () => {
    expect(trangThaiCuaSo(null, "PUBLISHED", t0)).toBe("chua_cong_bo");
    expect(trangThaiCuaSo(CB, "PUBLISHED", t0 + 20 * NGAY)).toBe("chua_mo");
    expect(trangThaiCuaSo(CB, "MONITORING", t0 + 21 * NGAY)).toBe("dang_mo");
    expect(trangThaiCuaSo(CB, "APPEAL", t0 + 35 * NGAY - 1)).toBe("dang_mo");
    expect(trangThaiCuaSo(CB, "MONITORING", t0 + 35 * NGAY)).toBe("da_dong");
    expect(trangThaiCuaSo(CB, "ARCHIVED", t0 + 25 * NGAY)).toBe("da_dong");
    expect(trangThaiCuaSo(CB, "ALLOCATED", t0 + 25 * NGAY)).toBe("chua_cong_bo");
  });
});

describe("BS1 đầu vào", () => {
  it("hợp lệ, nhận xét rỗng thành null", () => {
    expect(kiemTraGui({ hai_long: "4", chon_lai: "1", nhan_xet: "  " })).toEqual({ ok: true, hai_long: 4, chon_lai: true, nhan_xet: null });
  });
  it.each([["0", "1", ""], ["6", "1", ""], ["x", "1", ""], ["3", "", ""], ["3", "2", ""], ["3", "1", "a".repeat(301)]])("sai: %s %s", (h, c, n) => {
    expect(kiemTraGui({ hai_long: h, chon_lai: c, nhan_xet: n }).ok).toBe(false);
  });
  it("300 ký tự thì được", () => {
    expect(kiemTraGui({ hai_long: "3", chon_lai: "0", nhan_xet: "a".repeat(300) }).ok).toBe(true);
  });
  it("phần trăm", () => {
    expect(phanTramKhaoSat([1, 1, 2, 0, 0], 2)).toBe(50);
    expect(phanTramKhaoSat([0, 0, 0, 0, 0], 0)).toBe(0);
  });
});

describe("BS1 việc cần làm và chuông", () => {
  const clb = (da: boolean) => ({ club_id: "c", ten: "A", da_tra_loi: da, hai_long: null, chon_lai: null, nhan_xet: null });
  it("chỉ hiện khi cửa sổ mở và có CLB", () => {
    expect(mucKhaoSat(null).hien).toBe(false);
    expect(mucKhaoSat({ trang_thai: "chua_mo", mo: null, dong: null, clb: [clb(false)] }).hien).toBe(false);
    expect(mucKhaoSat({ trang_thai: "dang_mo", mo: null, dong: null, clb: [] }).hien).toBe(false);
    expect(mucKhaoSat({ trang_thai: "dang_mo", mo: null, dong: "d", clb: [clb(false), clb(true)] })).toEqual({ hien: true, conLai: 1, tong: 2, dongLuc: "d" });
  });
  it("loại thông báo có chữ ở cả hai ngôn ngữ", () => {
    expect(LOAI_BIET).toContain("khao_sat_tuan3");
    for (const m of [vi, en] as Array<{ thongBao: { loai: Record<string, string> } }>) expect(m.thongBao.loai.khao_sat_tuan3).toBeTruthy();
  });
  it("mọi mã lỗi SQL có chữ", () => {
    for (const m of [vi, en] as Array<{ bs1: { loi: Record<string, string> } }>)
      for (const c of ["khao_sat_chua_mo", "khao_sat_da_dong", "du_lieu_sai", "khong_du_quyen", "che_do_chi_doc", "loi_chung"]) expect(m.bs1.loi[c], c).toBeTruthy();
  });
});
