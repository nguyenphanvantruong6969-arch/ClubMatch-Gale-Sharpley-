import { describe, expect, it } from "vitest";
import { gomKetQua, type DongSan } from "../src/lib/phan_bo/cua_toi";
import { lyDoCaoHon } from "../src/lib/phan_bo/ly_do";
import { buocThuatSi, phanTramBuoc, phanTramTheoLop } from "../src/lib/trang_chu_admin/viec_tiep";

const tt = (d: Parameters<typeof buocThuatSi>[0]) => buocThuatSi(d).map((b) => `${b.ma}:${b.trangThai}`).join(" ");

describe("UX1 thuật sĩ 5 bước", () => {
  it("trường mới: chỉ bước 1 xong, bước 2 đang làm", () => {
    expect(tt({ coDanhSach: false, coMa: false, phase: null })).toBe(
      "taoTruong:xong nhapDanhSach:dang phatMa:chua moDongCong:chua xepCongBo:chua");
    expect(phanTramBuoc(buocThuatSi({ coDanhSach: false, coMa: false, phase: null }))).toBe(20);
  });

  it("đọc lỗi (null) coi như chưa xong", () => {
    expect(buocThuatSi({ coDanhSach: null, coMa: null, phase: null })[1].trangThai).toBe("dang");
  });

  it("cổng đang mở: bước 4 đang làm; đóng cổng thì sang bước 5; công bố thì xong hết", () => {
    expect(tt({ coDanhSach: true, coMa: true, phase: "OPEN" })).toContain("moDongCong:dang");
    expect(tt({ coDanhSach: true, coMa: true, phase: "CLOSED" })).toContain("moDongCong:xong xepCongBo:dang");
    expect(tt({ coDanhSach: true, coMa: true, phase: "ALLOCATED" })).toContain("xepCongBo:dang");
    const het = buocThuatSi({ coDanhSach: true, coMa: true, phase: "ARCHIVED" });
    expect(het.every((b) => b.trangThai === "xong")).toBe(true);
    expect(phanTramBuoc(het)).toBe(100);
  });

  it("làm lệch thứ tự: bước sau đã xong vẫn tính xong, bước đang làm là bước đầu tiên chưa xong", () => {
    expect(tt({ coDanhSach: false, coMa: true, phase: "PUBLISHED" })).toBe(
      "taoTruong:xong nhapDanhSach:dang phatMa:xong moDongCong:xong xepCongBo:xong");
  });

  it("% đã nộp theo lớp: lớp chậm nhất lên đầu, bỏ lớp rỗng", () => {
    expect(phanTramTheoLop([
      { lop: "10A", da_nop: 30, tong: 40 },
      { lop: "10B", da_nop: 5, tong: 40 },
      { lop: "10C", da_nop: 0, tong: 0 },
      { lop: "9A", da_nop: 5, tong: 40 },
    ])).toEqual([
      { lop: "10B", nop: 5, tong: 40, pt: 13 },
      { lop: "9A", nop: 5, tong: 40, pt: 13 },
      { lop: "10A", nop: 30, tong: 40, pt: 75 },
    ]);
  });
});

const dong = (rank: number | null, outcome: string, club_id = `c${rank}`) => ({ rank, outcome, club_id });

describe("UX2 thẻ kết quả", () => {
  it("chỉ giữ nguyện vọng cao hơn chỗ được xếp, theo thứ tự", () => {
    const lines = [dong(3, "ACCEPTED"), dong(1, "REJECTED"), dong(4, "REJECTED"), dong(2, "REJECTED"), dong(null, "FALLBACK", "td")];
    expect(lyDoCaoHon({ club_id: "c3", rank: 3, lines }).map((l) => l.rank)).toEqual([1, 2]);
    expect(lyDoCaoHon({ club_id: null, rank: null, lines }).map((l) => l.rank)).toEqual([1, 2, 4]);
    expect(lyDoCaoHon({ club_id: "td", rank: null, lines }).map((l) => l.rank)).toEqual([1, 2, 4]);
    expect(lyDoCaoHon({ club_id: "c1", rank: 1, lines: [dong(1, "ACCEPTED")] })).toEqual([]);
  });

  it("gom bảng dựng sẵn: học kỳ mới nhất, buổi theo nhãn, gộp tên CLB", () => {
    const r = (term: string, day: string, label: string, clb: Record<string, { name: string; type: string }>, at: string): DongSan => ({
      term_id: term, term_name: `HK ${term}`, term_created_at: at, day_id: day, day_label: label, club_id: null, rank: null, lottery_no: 7, reason: "",
      lines: [], clb, published_at: at, term: { phase: "APPEAL" },
    });
    const kq = gomKetQua([
      r("t2", "d2", "Thứ 5", { b: { name: "B", type: "FREE" } }, "2026-12-02"),
      r("t2", "d1", "Thứ 3", { a: { name: "A", type: "LIMITED" } }, "2026-12-02"),
      r("t1", "d0", "Thứ 2", { z: { name: "Z", type: "FREE" } }, "2026-06-01"),
    ]);
    expect(kq?.hocKy).toEqual({ id: "t2", name: "HK t2", phase: "APPEAL" });
    expect(kq?.ngay.map((n) => n.label)).toEqual(["Thứ 3", "Thứ 5"]);
    expect(Object.keys(kq?.clb ?? {}).sort()).toEqual(["a", "b"]);
    expect(kq?.dong).toHaveLength(2);
    expect(gomKetQua([])).toBeNull();
  });
});
