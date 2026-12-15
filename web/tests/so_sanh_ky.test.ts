import { describe, expect, it } from "vitest";
import { dongKy, hangXuat, huongDoi, xuHuongClb, type KyTho } from "@/lib/phan_bo/so_sanh_ky";

const ky = (o: Partial<KyTho> & { ten: string }): KyTho => ({
  term_id: o.ten, phase: "PUBLISHED", mo_phong: false, run_id: "r", chon_luc: "2026-01-01T00:00:00Z",
  tong: { n: 10, so_em: 10, nv1: 7, top2: 9, tu_do: 1, chua_co: 0, cham_boc_tham: 2 },
  phan_hoi: { tra_loi: 0, diem_tb: null }, khieu_nai: 0, theo_clb: [], ...o,
});

describe("BS4 so sánh học kỳ", () => {
  it("phần trăm trên số lượt, chia 0 cho 0", () => {
    const [a, b] = dongKy([ky({ ten: "HK1" }), ky({ ten: "HK2", tong: { n: 0, so_em: 0, nv1: 0, top2: 0, tu_do: 0, chua_co: 0, cham_boc_tham: 0 } })]);
    expect([a.nv1, a.top2, a.bocTham, a.chuaCo]).toEqual([70, 90, 20, 0]);
    expect([b.nv1, b.top2, b.bocTham]).toEqual([0, 0, 0]);
  });

  it("giữ nhãn mô phỏng và điểm hài lòng ẩn (null) khi dưới ngưỡng", () => {
    const [a] = dongKy([ky({ ten: "HK3", mo_phong: true, phan_hoi: { tra_loi: 3, diem_tb: null } })]);
    expect(a.moPhong).toBe(true);
    expect(a.hailong).toBeNull();
    expect(a.traLoi).toBe(3);
  });

  it("xu hướng CLB ghép theo tên không phân biệt hoa thường, kỳ vắng là null", () => {
    const k = [
      ky({ ten: "HK1", theo_clb: [{ ten: "Robot", nhu_cau: 30, cho: 20 }, { ten: "Cờ vua", nhu_cau: 5, cho: 0 }] }),
      ky({ ten: "HK2", theo_clb: [{ ten: " robot ", nhu_cau: 10, cho: 20 }] }),
      ky({ ten: "HK3", theo_clb: [] }),
    ];
    const r = xuHuongClb(k);
    expect(r.map((x) => x.ten)).toEqual(["Robot", "Cờ vua"]);
    expect(r[0].diem).toEqual([{ nhuCau: 30, cho: 20, tiSo: 1.5 }, { nhuCau: 10, cho: 20, tiSo: 0.5 }, null]);
    expect(r[1].diem[0]).toEqual({ nhuCau: 5, cho: 0, tiSo: null });
  });

  it("CLB tự do (cho null) không làm hỏng tỉ số", () => {
    const r = xuHuongClb([ky({ ten: "HK1", theo_clb: [{ ten: "Tự do", nhu_cau: 4, cho: null }] })]);
    expect(r[0].diem[0]).toEqual({ nhuCau: 4, cho: 0, tiSo: null });
  });

  it("hướng đổi: cần hai kỳ có số liệu, dưới ngưỡng là đứng yên", () => {
    expect(huongDoi([70])).toBeNull();
    expect(huongDoi([null, 70, null])).toBeNull();
    expect(huongDoi([60, 70])).toBe("tang");
    expect(huongDoi([80, 70, null])).toBe("giam");
    expect(huongDoi([70, 70.2])).toBe("dung");
  });

  it("hàng xuất: dòng đầu là tiêu đề, kỳ mô phỏng có nhãn", () => {
    const h = hangXuat([ky({ ten: "HK1" }), ky({ ten: "HK2", mo_phong: true })], ["kỳ", "em"], "mô phỏng");
    expect(h[0]).toEqual(["kỳ", "em"]);
    expect(h[1][0]).toBe("HK1");
    expect(h[2][0]).toBe("HK2 (mô phỏng)");
  });
});
