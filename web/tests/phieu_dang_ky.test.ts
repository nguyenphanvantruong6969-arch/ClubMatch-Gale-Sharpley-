import { describe, expect, it } from "vitest";
import { danhSachCachDat, macDinh, type Loai, type TrangThaiNgay } from "../src/lib/hoc_ky/huy_chuong";
import {
  CHU_KY_DEM_CHO_GIAY, TOI_DA_NGUYEN_VONG, boKhoiDanhSach, clbNhanHuyChuong, conLai, datHuyChuongVaoO, dichChuyen, dua,
  dungLaiPhieu, kiemTraNop, mucCho, nhuongCho, phieuRong, themVaoDanhSach, thanhPayload, viTriKeo,
} from "../src/lib/hoc_ky/phieu_dang_ky";

const loai = (m: Record<string, Loai>) => (id: string) => m[id] ?? "LIMITED";
const khoa = (t: TrangThaiNgay) => JSON.stringify(Object.entries(t.huyChuong).sort());

describe("ô huy chương tới được MỌI cách đặt (phản chiếu tests/test_fa_m3_huy_chuong_b.py)", () => {
  it("3 CLB: duyệt bằng thao tác 'ô X nay thuộc CLB Y' thấy đủ 6 cách", () => {
    const l = loai({});
    const dau = macDinh(["A", "B", "C"], l);
    const thay = new Map<string, TrangThaiNgay>([[khoa(dau), dau]]);
    const hangDoi = [dau];
    while (hangDoi.length) {
      const t = hangDoi.shift()!;
      for (const o of ["GOLD", "SILVER", "BRONZE"] as const) for (const c of ["A", "B", "C"]) {
        const n = datHuyChuongVaoO(t, o, c, l);
        if (!thay.has(khoa(n))) { thay.set(khoa(n), n); hangDoi.push(n); }
      }
    }
    const can = danhSachCachDat(["A", "B", "C"]).map((x) => JSON.stringify(Object.entries(x).sort()));
    expect(can).toHaveLength(6);
    expect([...thay.keys()].sort()).toEqual(can.sort());
  });
  it("4 CLB: tới được cả 24 cách (huy chương chuyển sang CLB chưa có huy chương)", () => {
    const l = loai({});
    const dau = macDinh(["A", "B", "C", "D"], l);
    const thay = new Map([[khoa(dau), dau]]);
    const q = [dau];
    while (q.length) {
      const t = q.shift()!;
      for (const o of ["GOLD", "SILVER", "BRONZE"] as const) for (const c of ["A", "B", "C", "D"]) {
        const n = datHuyChuongVaoO(t, o, c, l);
        if (!thay.has(khoa(n))) { thay.set(khoa(n), n); q.push(n); }
      }
    }
    expect(thay.size).toBe(24);
  });
  it("CLB Tự do không bao giờ nhận huy chương; CLB ngoài danh sách bị từ chối", () => {
    const l = loai({ F: "FREE" });
    const t = macDinh(["F", "A", "B"], l);
    expect(datHuyChuongVaoO(t, "GOLD", "F", l)).toBe(t);
    expect(datHuyChuongVaoO(t, "GOLD", "Z", l)).toBe(t);
    expect(clbNhanHuyChuong(t, l)).toEqual(["A", "B"]);
  });
});

describe("danh sách xếp hạng", () => {
  it("Lên / Xuống đổi chỗ, ra khỏi biên thì giữ nguyên", () => {
    expect(dichChuyen(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]);
    expect(dichChuyen(["a", "b", "c"], 1, 1)).toEqual(["a", "c", "b"]);
    const ds = ["a", "b"];
    expect(dichChuyen(ds, 0, -1)).toBe(ds);
    expect(dichChuyen(ds, 1, 1)).toBe(ds);
  });
  it("kéo-thả: dua()", () => {
    expect(dua(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(dua(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
    expect(dua(["a", "b"], 0, 9)).toEqual(["b", "a"]);
  });
  // PX32: mỗi dòng cao 40, hở 8; dòng giữa cao 80 (tên dài xuống hàng).
  const khung = [{ tren: 0, cao: 40 }, { tren: 48, cao: 80 }, { tren: 136, cao: 40 }];
  it("kéo-thả: viTriKeo() đổi chỗ khi mép dòng qua giữa dòng bên cạnh", () => {
    expect(viTriKeo(khung, 1, 0)).toBe(1); // bấm giữ, chưa kéo
    expect(viTriKeo(khung, 0, 47)).toBe(0);
    expect(viTriKeo(khung, 0, 49)).toBe(1);
    expect(viTriKeo(khung, 0, 999)).toBe(2);
    expect(viTriKeo(khung, 2, -47)).toBe(2);
    expect(viTriKeo(khung, 2, -49)).toBe(1);
    expect(viTriKeo(khung, 2, -999)).toBe(0);
    expect(viTriKeo([], 0, 10)).toBe(0);
  });
  it("kéo-thả: nhuongCho() dời đúng bằng chỗ của dòng đang kéo, và chỉ các dòng nằm giữa", () => {
    expect([0, 1, 2].map((i) => nhuongCho(khung, 0, 1, i))).toEqual([0, -48, 0]);
    expect([0, 1, 2].map((i) => nhuongCho(khung, 1, 0, i))).toEqual([88, 0, 0]);
    expect([0, 1, 2].map((i) => nhuongCho(khung, 2, 0, i))).toEqual([48, 48, 0]);
    expect([0, 1, 2].map((i) => nhuongCho(khung, 1, 1, i))).toEqual([0, 0, 0]);
  });
  it("còn mặc định: đổi thứ tự suy lại huy chương; đã chỉnh tay: giữ, không dồn", () => {
    const l = loai({});
    let t = macDinh(["A", "B", "C"], l);
    t = themVaoDanhSach(t, "D", l);
    expect(t.huyChuong).toEqual({ A: "GOLD", B: "SILVER", C: "BRONZE" });
    t = { ...datHuyChuongVaoO(t, "GOLD", "C", l) };
    expect(t.laMacDinh).toBe(false);
    const sau = boKhoiDanhSach(t, "A", l);
    expect(sau.huyChuong).toEqual({ B: "SILVER", C: "GOLD" });   // không dồn lại
  });
  it(`tối đa ${TOI_DA_NGUYEN_VONG} nguyện vọng, không trùng`, () => {
    const l = loai({});
    let t = macDinh([], l);
    for (let i = 0; i < 15; i++) t = themVaoDanhSach(t, `c${i}`, l);
    expect(t.thuTu).toHaveLength(10);
    expect(themVaoDanhSach(t, "c0", l)).toBe(t);
  });
});

describe("nộp, lưu, dựng lại", () => {
  const ngay = [{ id: "d1", label: "Thứ 2" }, { id: "d2", label: "Thứ 3" }];
  it("thiếu buổi → một lỗi `ngay_chua_chon` có tên các buổi", () => {
    const p = phieuRong(ngay);
    p.d1 = macDinh(["A"], loai({}));
    expect(kiemTraNop(p, ngay)).toEqual([{ code: "ngay_chua_chon", params: { ngay: "Thứ 3" } }]);
    p.d2 = macDinh(["B"], loai({}));
    expect(kiemTraNop(p, ngay)).toEqual([]);
  });
  it("payload đúng dạng của luu_dang_ky; dựng lại từ dòng đã lưu cho ra đúng phiếu", () => {
    const l = loai({ F: "FREE" });
    const p = phieuRong(ngay);
    p.d1 = datHuyChuongVaoO(macDinh(["F", "A", "B", "C"], l), "GOLD", "C", l);
    p.d2 = macDinh(["X"], l);
    const pl = thanhPayload(p, ngay);
    expect(pl[0]).toEqual({ day_id: "d1", clubs: ["F", "A", "B", "C"], medals: { C: "GOLD", B: "SILVER", A: "BRONZE" }, is_default: false });
    const pref = pl.flatMap((d) => d.clubs.map((c, i) => ({ day_id: d.day_id, club_id: c, rank: i + 1 })));
    const hc = pl.flatMap((d) => Object.entries(d.medals).map(([c, m]) => ({ day_id: d.day_id, club_id: c, medal: m, is_default: d.is_default })));
    const lai = dungLaiPhieu(ngay, pref.reverse(), hc);
    expect(lai.d1.thuTu).toEqual(["F", "A", "B", "C"]);
    expect(lai.d1.huyChuong).toEqual(p.d1.huyChuong);
    expect(lai.d1.laMacDinh).toBe(false);
    expect(lai.d2.laMacDinh).toBe(true);
  });
});

describe("bộ đếm chỗ và hạn", () => {
  it("vượt chỗ → dong = true (kèm chữ), chưa có chỉ tiêu → không thanh", () => {
    expect(mucCho(37, 40)).toEqual({ tyLe: 37 / 40, dong: false, coChiTieu: true });
    expect(mucCho(45, 40)).toEqual({ tyLe: 1, dong: true, coChiTieu: true });
    expect(mucCho(5, null).coChiTieu).toBe(false);
  });
  it("chu kỳ đếm ≥ 15 giây", () => expect(CHU_KY_DEM_CHO_GIAY).toBeGreaterThanOrEqual(15));
  it("còn lại: ngày + giờ; hết hạn hoặc không có hạn → null", () => {
    const bay = new Date("2026-12-10T00:00:00Z");
    expect(conLai("2026-12-12T05:00:00Z", bay)).toEqual({ ngay: 2, gio: 5 });
    expect(conLai("2026-12-09T00:00:00Z", bay)).toBeNull();
    expect(conLai(null, bay)).toBeNull();
  });
});

describe("ô huy chương đang trống", () => {
  it("CLB được chọn nhận ô; huy chương cũ của nó bỏ trống; không bao giờ có 2 CLB cùng huy chương", () => {
    const l = loai({});
    let t = macDinh(["A", "B", "C"], l);
    t = datHuyChuongVaoO(t, "GOLD", "C", l);                    // C vàng, A đồng
    t = { ...t, thuTu: ["B", "C"], huyChuong: { B: "SILVER", C: "GOLD" } };   // A bị bỏ, ô Đồng trống
    const n = datHuyChuongVaoO(t, "BRONZE", "B", l);
    expect(n.huyChuong).toEqual({ B: "BRONZE", C: "GOLD" });
    expect(new Set(Object.values(n.huyChuong)).size).toBe(Object.values(n.huyChuong).length);
  });
  it("ô trống: CLB Tự do vẫn không nhận được huy chương", () => {
    const l = loai({ F: "FREE" });
    const t: TrangThaiNgay = { thuTu: ["F", "B"], huyChuong: { B: "SILVER" }, laMacDinh: false };
    expect(datHuyChuongVaoO(t, "GOLD", "F", l)).toBe(t);
  });
});
