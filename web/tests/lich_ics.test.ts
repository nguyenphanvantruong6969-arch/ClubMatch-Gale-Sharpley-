import { describe, expect, it } from "vitest";
import { gap, ngayDauTien, taoIcs, tenTepIcs, thoat, type LichCuaToi } from "@/lib/lich/ics";
import { docFlash } from "@/lib/portal/dieu_huong";

const L: LichCuaToi = {
  term: { id: "11111111-1111-4111-8111-111111111111", name: "HK2 2026-2027" },
  org: { name: "THPT A", slug: "a" },
  tu: "2027-01-04",
  den: "2027-05-28",
  muc: [
    { day_id: "d", label: "Chiều thứ Tư", thu: 3, bat_dau: "17:00", ket_thuc: "18:30", club_id: "c1", club_name: "Robot, AI; và\nKhoa học", vai: "hoc_sinh" },
    { day_id: "e", label: "Sáng thứ Bảy", thu: 6, bat_dau: null, ket_thuc: null, club_id: "c2", club_name: "Cờ vua", vai: "giao_vien" },
    { day_id: "f", label: "Sai", thu: 9, bat_dau: null, ket_thuc: null, club_id: "c3", club_name: "Bỏ", vai: "hoc_sinh" },
  ],
};
const NHAN = { tenLich: "CLB", vai: { hoc_sinh: "học sinh", giao_vien: "giáo viên" }, moTa: () => "x" };

describe("D2 lịch .ics", () => {
  it("ngày đầu tiên đúng thứ (1 = thứ Hai)", () => {
    expect(ngayDauTien("2027-01-04", 1)).toBe("2027-01-04"); // thứ Hai
    expect(ngayDauTien("2027-01-04", 3)).toBe("2027-01-06");
    expect(ngayDauTien("2027-01-04", 7)).toBe("2027-01-10");
    expect(ngayDauTien("2027-01-06", 1)).toBe("2027-01-11");
    expect(ngayDauTien("x", 1)).toBeNull();
    expect(ngayDauTien("2027-01-04", 0)).toBeNull();
  });

  it("thoát ký tự đặc biệt", () => {
    expect(thoat("a,b;c\\d\ne")).toBe("a\\,b\\;c\\\\d\\ne");
  });

  it("gập dòng dài không quá 75 byte và không cắt ký tự", () => {
    const dai = `SUMMARY:${"Câu lạc bộ ".repeat(20)}`;
    const ra = gap(dai).split("\r\n");
    for (const d of ra) expect(new TextEncoder().encode(d).length).toBeLessThanOrEqual(75);
    expect(ra.map((d, i) => (i ? d.slice(1) : d)).join("")).toBe(dai);
  });

  it("dựng sự kiện lặp hằng tuần, có giờ và cả ngày, bỏ mục sai", () => {
    const s = taoIcs(L, NHAN, new Date("2027-01-01T00:00:00Z"));
    expect(s.startsWith("BEGIN:VCALENDAR\r\n") && s.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(s.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(s).toContain("DTSTART;TZID=Asia/Ho_Chi_Minh:20270106T170000");
    expect(s).toContain("DTEND;TZID=Asia/Ho_Chi_Minh:20270106T183000");
    expect(s).toContain("RRULE:FREQ=WEEKLY;BYDAY=WE;UNTIL=20270528T165959Z");
    expect(s).toContain("DTSTART;VALUE=DATE:20270109");
    expect(s).toContain("DTEND;VALUE=DATE:20270110");
    expect(s).toContain("BYDAY=SA");
    expect(s).toContain("Robot\\, AI\\; và\\nKhoa học");
    expect(s).toContain("DTSTAMP:20270101T000000Z");
    expect(s.split("\r\n").every((d) => !d.includes("\n"))).toBe(true);
  });

  it("giờ sai hoặc ngày đầu sau ngày cuối thì bỏ", () => {
    const sai = { ...L, muc: [{ ...L.muc[0], bat_dau: "18:00", ket_thuc: "17:00" }] };
    expect(taoIcs(sai, NHAN)).not.toContain("BEGIN:VEVENT");
    const ngan = { ...L, tu: "2027-01-04", den: "2027-01-05" };
    expect(taoIcs(ngan, NHAN)).not.toContain("BEGIN:VEVENT");
  });

  it("tên tệp ASCII", () => {
    expect(tenTepIcs("Học kỳ 2 / 2026–2027")).toBe("lich-clb-Hoc-ky-2-2026-2027.ics");
    expect(tenTepIcs("đ")).toBe("lich-clb-d.ics");
    expect(tenTepIcs("!!!")).toBe("lich-clb-hoc-ky.ics");
  });

  it("flash daLuuLich hợp lệ", () => {
    expect(docFlash({ ok: "daLuuLich" })).toEqual({ ok: "daLuuLich", params: {} });
  });
});
