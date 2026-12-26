/** NC1: ngày nghỉ chung của cả trường (phần web). Dữ liệu MÔ PHỎNG. */
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { gomBuoi } from "../src/lib/hoc_sinh/trang_chu";
import { taoIcs, type MucLich, type Nghi } from "../src/lib/lich/ics";
import { chiaNgayNghi, coTheGui, type NgayNghi } from "../src/lib/lich/ngay_nghi";
import { docFlash } from "../src/lib/portal/dieu_huong";
import { khoaNoiDung, thamSoNoiDung } from "../src/lib/thong_bao/du_lieu";
import { tachCau } from "../src/lib/thong_bao/nhom";

const HOM_NAY = "2027-01-06";
const dot = (them: Partial<NgayNghi> = {}): NgayNghi => ({
  id: "a", ten: "Tết", tu: "2027-01-11", den: "2027-01-24", da_bao: false, so_buoi: 4, so_nguoi: 30, so_da_bao: 0, ...them,
});

describe("NC1 đợt nghỉ", () => {
  it("đợt đang và sắp nghỉ đứng trước theo ngày, đợt đã qua gấp riêng, mới nhất trước", () => {
    const k = chiaNgayNghi([dot({ id: "xa" }), dot({ id: "cu", den: "2027-01-05", tu: "2027-01-05" }), dot({ id: "dang", tu: "2027-01-01", den: HOM_NAY }),
      dot({ id: "cu_hon", tu: "2026-12-01", den: "2026-12-02" })], HOM_NAY);
    expect([k.toi.map((n) => n.id), k.qua.map((n) => n.id)]).toEqual([["dang", "xa"], ["cu", "cu_hon"]]);
  });
  it("chỉ mời gửi khi đã công bố, chưa gửi, chưa qua và có người nhận", () => {
    expect(coTheGui(dot(), "PUBLISHED", HOM_NAY)).toBe(true);
    for (const [n, pha] of [[dot(), "ALLOCATED"], [dot(), "ARCHIVED"], [dot({ da_bao: true }), "PUBLISHED"],
      [dot({ so_nguoi: 0 }), "MONITORING"], [dot({ tu: "2027-01-01", den: "2027-01-05" }), "APPEAL"]] as const) {
      expect(coTheGui(n, pha, HOM_NAY)).toBe(false);
    }
  });
});

const truong = (...ngay: string[]): Nghi[] => ngay.map((x) => ({ ngay: x, ly_do: "Tết", chung: true }));
// 2027-01-08 là thứ Sáu.
const muc: MucLich = { day_id: "d1", label: "Thứ Sáu", thu: 5, bat_dau: "15:30", ket_thuc: "17:00", club_id: "c1", club_name: "Guitar", vai: "hoc_sinh",
  nghi: truong("2027-01-08", "2027-01-15", "2027-01-22") };

describe("NC1 kỳ nghỉ dài đi qua các trang của BN1", () => {
  const lich = { tu: "2026-09-01", den: "2027-05-30", muc: [muc] };
  it("trang học sinh nhảy tới buổi đầu tiên sau kỳ nghỉ", () => {
    const x = gomBuoi({ ngay: [], dong: [{ day_id: "d1", club_id: "c1" }], clb: {}, doi: [], lich, phong: [], bay: new Date("2027-01-06T08:00:00+07:00") })[0];
    expect([x.toi, x.nghi.length]).toEqual([{ loai: "ngay", ngay: "2027-01-29" }, 3]);
  });
  it("tệp lịch bỏ đúng ba buổi", () => {
    const ics = taoIcs({ ...lich, term: { id: "t", name: "HK" }, org: { name: "o", slug: "o" } }, { tenLich: "x", vai: { hoc_sinh: "hs", giao_vien: "gv" }, moTa: () => "m" });
    expect(ics.replace(/\r\n /g, "")).toContain("EXDATE;TZID=Asia/Ho_Chi_Minh:20270108T153000,20270115T153000,20270122T153000");
  });
});

describe("NC1 thông báo và thông điệp", () => {
  it("tin ngày nghỉ có tên đợt và khoảng ngày; payload thiếu thì như cũ", () => {
    for (const k of ["ngay_nghi", "ngay_nghi_huy"]) expect(khoaNoiDung(k)).toBe(k);
    expect(thamSoNoiDung({ term_name: "HK1", payload: { ten: "Tết", tu: "2027-01-11", den: "2027-01-24" } }).nghi).toEqual({ ten: "Tết", tu: "2027-01-11", den: "2027-01-24" });
    expect(thamSoNoiDung({ term_name: "HK1", payload: { tu: "<b>", den: 3 } }).nghi).toBeUndefined();
  });
  it("gộp với PM3: tên đợt nghỉ có dấu chấm không làm vỡ câu đậm trong hộp thông báo", () => {
    const TEN = "Nghỉ lễ 30/4. 1/5 $&";
    for (const d of [vi, en]) for (const k of ["ngay_nghi", "ngay_nghi_huy", "ngay_nghi_huy_mot_phan"] as const) {
      const cau = (_hocKy: string, ten: string) => d.thongBao.loai[k].replaceAll("{ten}", () => ten).replaceAll("{khoang}", "x");
      expect(tachCau(cau, "HK1", TEN), k).toEqual({ dau: cau("HK1", TEN), sau: "" });
    }
  });
  it("lời báo sau khi bấm được nhận trên URL", () => {
    for (const ok of ["daThemNgayNghi", "daGoNgayNghi", "daBaoNgayNghi"]) expect(docFlash({ ok })).toEqual({ ok, params: {} });
  });
  it("vi và en cùng khoá, không có dấu chấm giữa hay xưng hô thân mật", () => {
    const khoa = (o: object) => Object.keys(o).sort();
    expect(khoa(en.ngayNghi)).toEqual(khoa(vi.ngayNghi));
    for (const s of Object.values(vi.ngayNghi)) expect(s).not.toMatch(/\u00b7|(^| )(bạn|em|mình)( |[.,]|$)/i);
  });
  it("mọi mã lỗi của migration đều có câu ở cả hai ngôn ngữ", () => {
    for (const m of ["ten_ngay_nghi_sai", "ngay_nghi_sai", "ngay_nghi_ngoai_lich", "qua_nhieu_ngay_nghi", "ngay_nghi_da_qua", "khong_co_nguoi_nhan", "ngay_nghi_chung"]) {
      for (const d of [vi, en]) expect(d.hocKy.loi).toHaveProperty(m);
    }
  });
});
