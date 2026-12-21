import { describe, expect, it } from "vitest";
import { baoCaoTongHop, docBienBan, docPhieu, nguonQuyetDinh, sapPhieu, type Phieu } from "@/lib/phan_bo/bien_ban";
import type { Rest } from "@/lib/db/rest";

const tong = { n: 10, nv1: 6, co_nv: 8, tu_do: 1, chua_co: 1, cham_boc_tham: 3, vao_nho_boc_tham: 2, so_em: 5 };

describe("BS3 nguonQuyetDinh", () => {
  it("tách vào nhờ bốc thăm khỏi vào nhờ dữ liệu", () => {
    const x = nguonQuyetDinh(tong);
    expect(x).toMatchObject({ daXep: 9, nhoBocTham: 2, nhoDuLieu: 7, chamBocTham: 3, chamBocThamTi: 30, nhoBocThamTi: 22.2 });
  });
  it("không chia cho 0 và không âm", () => {
    const x = nguonQuyetDinh({ n: 0, tu_do: 0, chua_co: 0, cham_boc_tham: 0, vao_nho_boc_tham: 0 });
    expect(x).toMatchObject({ daXep: 0, nhoDuLieu: 0, chamBocThamTi: 0, nhoBocThamTi: 0 });
    expect(nguonQuyetDinh({ ...tong, vao_nho_boc_tham: 99 }).nhoDuLieu).toBe(0);
  });
});

describe("BS3 baoCaoTongHop", () => {
  const cb = { tong, theo_hang: [{ rank: 1, n: 6 }, { rank: 2, n: 1 }, { rank: 3, n: 1 }] };
  it("NV1, top-2, chưa có chỗ, chờ, khiếu nại", () => {
    const b = baoCaoTongHop(cb, [{ cho_xep: 2, dang_giu: 1, da_nhan: 0 }, { cho_xep: 1, dang_giu: 0, da_nhan: 1 }],
      [{ trang_thai: "cho" }, { trang_thai: "chap_nhan" }, { trang_thai: "chap_nhan" }, { trang_thai: "tu_choi" }], null);
    expect(b).toMatchObject({ nv1: 6, nv1Ti: 60, top2: 7, top2Ti: 70, nvSau: 2, chuaCo: 1, chuaCoTi: 10, tuDoTi: 10 });
    expect(b.cho).toEqual({ choXep: 3, dangGiu: 1, daNhan: 1 });
    expect(b.khieuNai).toEqual({ tong: 4, cho: 1, dangXem: 0, chapNhan: 2, tuChoi: 1 });
    expect(b.phanHoi).toBeNull();
  });
  it("giữ nguyên ngưỡng ẩn của C3 (phan_bo null khi dưới 5 người)", () => {
    const b = baoCaoTongHop(cb, [], [], { co_ket_qua: 8, tra_loi: 3, toi_thieu: 5, phan_bo: null });
    expect(b.phanHoi).toEqual({ traLoi: 3, coKetQua: 8, phanBo: null, toiThieu: 5 });
  });
  it("thiếu hạng 2 thì top-2 = NV1", () => {
    expect(baoCaoTongHop({ tong, theo_hang: [{ rank: 1, n: 6 }] }, [], [], null).top2).toBe(6);
  });
});

describe("BS3 phiếu và gọi hàm", () => {
  const p = (lop: string, ten: string, ma: string): Phieu => ({ ms: ma, ten, ma, lop, dong: [] });
  it("sắp theo lớp (số tự nhiên) rồi tên", () => {
    expect(sapPhieu([p("10A10", "An", "3"), p("10A2", "Lan", "2"), p("10A2", "An", "1")]).map((x) => x.ma)).toEqual(["1", "2", "3"]);
  });
  it("gọi đúng hàm và tham số", async () => {
    const goi: [string, unknown][] = [];
    const rest = { rpc: async (f: string, a: unknown) => { goi.push([f, a]); return { ok: true, data: null, errors: [] }; } } as unknown as Rest;
    await docBienBan(rest, "t", null); await docBienBan(rest, "t", "r"); await docPhieu(rest, "t", null); await docPhieu(rest, "t", "m");
    expect(goi).toEqual([
      ["bien_ban_boc_tham", { p_term: "t" }], ["bien_ban_boc_tham", { p_term: "t", p_run: "r" }],
      ["phieu_giai_trinh", { p_term: "t" }], ["phieu_giai_trinh", { p_term: "t", p_ms: "m" }],
    ]);
  });
});
