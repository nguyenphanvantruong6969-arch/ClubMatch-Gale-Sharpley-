import { describe, expect, it } from "vitest";
import { IntlMessageFormat } from "intl-messageformat";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import mau from "./fixtures/ly_do_mau.json";
import { cauLyDo, khoaLyDo, sapDong, soGon, trangThaiDong, type DongCauLyDo } from "@/lib/phan_bo/ly_do";
import { LOAI_BIET } from "@/lib/thong_bao/du_lieu";

type Bo = Record<string, string>;
const dich = (bo: Bo, locale: string) => (k: string, v?: Record<string, string | number>) =>
  String(new IntlMessageFormat(bo[k.replace(/^lyDo\./, "")], locale).format(v ?? {}));

describe("C2: câu lý do", () => {
  it("bản tiếng Việt trùng từng chữ câu của động cơ (tệp mẫu do test Python giữ khớp)", () => {
    const t = dich(vi.ketQua.lyDo as Bo, "vi");
    for (const x of mau) expect(cauLyDo(t, x.line as DongCauLyDo, x.ten_clb)).toBe(x.cau);
  });

  it("bản tiếng Anh có câu cho mọi dòng mẫu, đủ tên CLB khi câu nhắc CLB", () => {
    const t = dich(en.ketQua.lyDo as Bo, "en");
    for (const x of mau) {
      const c = cauLyDo(t, x.line as DongCauLyDo, x.ten_clb);
      expect(c.length).toBeGreaterThan(10);
      expect(c).not.toMatch(/[{}]/);
      if (x.cau.includes(x.ten_clb)) expect(c).toContain(x.ten_clb);
    }
  });

  it("mã lạ không đoán: dùng câu chung", () => {
    const l = { rank: 1, outcome: "REJECTED", reason: "MA_MOI", waitlist_pos: null, cut_score: null, diem_em: null, n_hoa: null, k_cho: null };
    expect(khoaLyDo(l, "X")[0]).toBe("khac");
  });

  it("thiếu điểm thì không in số trống", () => {
    const l = { rank: 1, outcome: "REJECTED", reason: "SCORE", waitlist_pos: null, cut_score: null, diem_em: 4, n_hoa: null, k_cho: null };
    expect(khoaLyDo(l, "X")[0]).toBe("diemKhongSo");
  });

  it("soGon như động cơ", () => {
    expect([soGon(12), soGon(7.5), soGon(7.256), soGon(null)]).toEqual(["12", "7.5", "7.26", ""]);
  });

  it("nhãn trạng thái và thứ tự dòng", () => {
    expect(trangThaiDong({ outcome: "ACCEPTED", reason: "ACCEPTED", waitlist_pos: null })).toBe("vao");
    expect(trangThaiDong({ outcome: "FALLBACK", reason: "HET_NGUYEN_VONG", waitlist_pos: null })).toBe("tuDo");
    expect(trangThaiDong({ outcome: "REJECTED", reason: "LOTTERY", waitlist_pos: 2 })).toBe("cho");
    expect(trangThaiDong({ outcome: "REJECTED", reason: "SCORE", waitlist_pos: null })).toBe("chuaVao");
    expect(trangThaiDong({ outcome: "REMOVED", reason: "CLUB_CLOSED", waitlist_pos: null })).toBe("khongMo");
    expect(sapDong([{ rank: null }, { rank: 3 }, { rank: 1 }]).map((x) => x.rank)).toEqual([1, 3, null]);
  });

  it("thông báo công bố kết quả là loại đã biết, có câu ở cả hai ngôn ngữ", () => {
    expect(LOAI_BIET).toContain("ket_qua_cong_bo");
    expect(vi.thongBao.loai.ket_qua_cong_bo).toContain("{hocKy}");
    expect(en.thongBao.loai.ket_qua_cong_bo).toContain("{hocKy}");
  });
});
