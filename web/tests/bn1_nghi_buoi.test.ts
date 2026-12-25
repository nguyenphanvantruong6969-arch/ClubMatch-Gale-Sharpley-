/** BN1: báo nghỉ buổi hoặc đổi phòng (phần web). Dữ liệu MÔ PHỎNG. */
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { gomBuoi, ngayToiBoNghi } from "../src/lib/hoc_sinh/trang_chu";
import { taoIcs, type LichCuaToi, type MucLich, type Nghi } from "../src/lib/lich/ics";
import { coBuoi, hienTin, KHOA_TIN, soanTin, type MauTin } from "../src/lib/phan_bo/buoi_nghi";

// 2026-12-24 là thứ Năm; buổi vào thứ Sáu (thu = 5).
const BAY = new Date("2026-12-24T08:00:00+07:00");
const L = { tu: "2026-09-01", den: "2027-01-08", thu: 5, ket_thuc: "17:00" };
const n = (...ngay: string[]): Nghi[] => ngay.map((x) => ({ ngay: x, ly_do: "Thi" }));

describe("BN1 buổi tới", () => {
  const kq = (ds: Nghi[], bay = BAY) => {
    const r = ngayToiBoNghi(L, ds, bay);
    return [r.toi.loai === "ngay" ? r.toi.ngay : r.toi.loai, r.nghi.map((x) => x.ngay)];
  };
  it("không có buổi nghỉ", () => expect(kq([])).toEqual(["2026-12-25", []]));
  it("một buổi nghỉ", () => expect(kq(n("2026-12-25"))).toEqual(["2027-01-01", ["2026-12-25"]]));
  it("nhiều buổi nghỉ liền nhau", () => expect(kq(n("2027-01-01", "2026-12-25"))).toEqual(["2027-01-08", ["2026-12-25", "2027-01-01"]]));
  it("nghỉ hết", () => expect(kq(n("2026-12-25", "2027-01-01", "2027-01-08"))).toEqual(["het", ["2026-12-25", "2027-01-01", "2027-01-08"]]));
  it("buổi nghỉ xa hơn không bị tính", () => expect(kq(n("2027-01-01"))).toEqual(["2026-12-25", []]));
  it("nghỉ đúng hôm nay", () => expect(kq(n("2026-12-25"), new Date("2026-12-25T08:00:00+07:00"))).toEqual(["2027-01-01", ["2026-12-25"]]));
});

const muc = (them: Partial<MucLich> = {}): MucLich => ({
  day_id: "d1", label: "Thứ Sáu", thu: 5, bat_dau: "15:30", ket_thuc: "17:00", club_id: "c1", club_name: "Guitar", vai: "hoc_sinh", ...them,
});

describe("BN1 trang chủ học sinh", () => {
  const dong = (m: MucLich) => gomBuoi({
    ngay: [], dong: [{ day_id: "d1", club_id: "c1" }], clb: {}, doi: [], lich: { tu: L.tu, den: L.den, muc: [m] },
    phong: [{ club_id: "c1", ngay: "2027-01-01", dia_diem: "B1" }], bay: BAY,
  })[0];
  it("bỏ buổi nghỉ và lấy phòng của buổi tới", () => {
    const x = dong(muc({ nghi: n("2026-12-25") }));
    expect([x.toi, x.phong, x.nghi.length]).toEqual([{ loai: "ngay", ngay: "2027-01-01" }, "B1", 1]);
  });
  it("thiếu `nghi` (chưa chạy migration) thì như cũ", () => {
    const x = dong(muc());
    expect([x.toi, x.nghi]).toEqual([{ loai: "ngay", ngay: "2026-12-25" }, []]);
  });
});

const lich = (m: MucLich): LichCuaToi => ({ term: { id: "t", name: "HK1" }, org: { name: "T", slug: "t" }, tu: L.tu, den: L.den, muc: [m] });
const ics = (m: MucLich) => taoIcs(lich(m), { tenLich: "x", vai: { hoc_sinh: "hs", giao_vien: "gv" }, moTa: () => "m" }, BAY).replace(/\r\n /g, "");

describe("BN1 tệp lịch", () => {
  it("EXDATE có giờ", () => expect(ics(muc({ nghi: n("2026-12-25", "2027-01-01") }))).toContain("\r\nEXDATE;TZID=Asia/Ho_Chi_Minh:20261225T153000,20270101T153000\r\n"));
  it("EXDATE cả ngày", () => expect(ics(muc({ bat_dau: null, ket_thuc: null, nghi: n("2026-12-25") }))).toContain("\r\nEXDATE;VALUE=DATE:20261225\r\n"));
  it("ngày không phải lần lặp hoặc ngoài khoảng thì bỏ", () => expect(ics(muc({ nghi: n("2026-12-26", "2027-01-15") }))).not.toContain("EXDATE"));
  it("thiếu `nghi`", () => expect(ics(muc())).not.toContain("EXDATE"));
});

const mau = Object.fromEntries(KHOA_TIN.map((k) => [k, vi.buoiNghi.tin[k]])) as MauTin;

describe("BN1 tin gửi câu lạc bộ", () => {
  it("nghỉ có lý do", () => expect(soanTin(mau, "nghi", { clb: "Guitar", ngay: "2026-12-25", giaTri: " Thi giữa kỳ " })).toEqual({
    tieuDe: "Nghỉ buổi Thứ Sáu 25/12: Guitar", noiDung: "Câu lạc bộ Guitar nghỉ buổi Thứ Sáu ngày 25/12. Lý do: Thi giữa kỳ",
  }));
  it("không lý do", () => expect(soanTin(mau, "nghi", { clb: "Guitar", ngay: "2026-12-25", giaTri: "" }).noiDung).not.toContain("Lý do"));
  it("đổi phòng", () => expect(soanTin(mau, "phong", { clb: "Guitar", ngay: "2026-12-25", giaTri: "B1" }).noiDung).toContain("B1"));
  it("tên đã có «Câu lạc bộ» (mọi kiểu chữ) thì không thêm lần nữa", () => {
    for (const clb of ["Câu lạc bộ Cờ", "CÂU LẠC BỘ Cờ"]) {
      for (const loai of ["nghi", "mo", "phong"] as const) expect(soanTin(mau, loai, { clb, ngay: "2026-12-25", giaTri: "B1" }).noiDung.match(/câu lạc bộ/gi)).toHaveLength(1);
    }
  });
  it("tên dài: tiêu đề cắt ở ranh giới từ và kết thúc bằng «…»", () => {
    const clb = "Câu lạc bộ Nghiên cứu khoa học liên môn và Sáng tạo kỹ thuật dành cho học sinh khối 10, 11 và 12";
    const td = soanTin(mau, "nghi", { clb, ngay: "2026-12-25", giaTri: "" }).tieuDe;
    expect([...td].length).toBeLessThanOrEqual(120);
    expect(td.endsWith("…")).toBe(true);
    expect(`Nghỉ buổi Thứ Sáu 25/12: ${clb} `).toContain(`${td.slice(0, -1)} `);
  });
});

describe("BN1 chữ", () => {
  const khoa = (o: object, p = ""): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? khoa(v, `${p}${k}.`) : [`${p}${k}`]));
  it("vi và en cùng khoá", () => expect(khoa(en.buoiNghi)).toEqual(khoa(vi.buoiNghi)));
  it("không có dấu chấm giữa và không xưng em", () => {
    const s = JSON.stringify([vi.buoiNghi, vi.hocKy.clbCuaBan]);
    expect(s).not.toContain("\u00b7");
    expect(s).not.toMatch(/(^|[\s"])[Ee]m([\s".,]|$)/);
  });
});

describe("BN1 ngày có buổi", () => {
  const d = { lich: { tu: "2026-09-01", den: "2027-01-08", thu: 5 }, buoi: [{ ngay: "2026-12-24" }] };
  it("đúng thứ trong học kỳ", () => expect(coBuoi(d, "2026-12-25")).toBe(true));
  it("sai thứ hoặc ngoài học kỳ", () => expect(["2026-12-23", "2027-01-15"].map((x) => coBuoi(d, x))).toEqual([false, false]));
  it("sai thứ nhưng đã ghi kế hoạch", () => expect(coBuoi(d, "2026-12-24")).toBe(true));
  it("không có lịch thì như cũ", () => expect(coBuoi({ lich: null, buoi: [] }, "2026-12-23")).toBe(true));
});

describe("BN1 xem trước khi đang gõ", () => {
  it("lý do đang gõ có ngay trong tin", () => expect(soanTin(mau, "nghi", { clb: "Guitar", ngay: "2026-12-25", giaTri: "Th" }).noiDung.endsWith("Lý do: Th")).toBe(true));
  it("phòng trống hoặc trùng phòng đang ghi thì chưa hiện tin", () => expect(["", "  ", " A204 "].map((x) => hienTin("phong", x, "A204"))).toEqual([false, false, false]));
  it("phòng khác thì hiện", () => expect([hienTin("phong", "B1", "A204"), hienTin("phong", "B1")]).toEqual([true, true]));
  it("nghỉ và sinh hoạt lại luôn hiện", () => expect([hienTin("nghi", ""), hienTin("mo", "")]).toEqual([true, true]));
});
