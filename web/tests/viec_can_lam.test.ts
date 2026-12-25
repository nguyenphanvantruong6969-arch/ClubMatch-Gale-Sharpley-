import { createElement } from "react";
import { coGiu } from "../src/i18n/giu_cho";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ViecCanLam from "../src/components/viec_can_lam/ViecCanLam";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import type { MucDanhSach } from "../src/lib/lam_bai/du_lieu";
import { gomViecCanLam, ngayGioVn, tinhHan, trangThaiThuThach, type TrangThaiPhieu } from "../src/lib/viec_can_lam/tong_hop";

const H = 3600_000;
const T0 = Date.parse("2026-12-12T00:00:00Z");
const iso = (ms: number) => new Date(ms).toISOString();

function muc(o: { mo: number; dong: number; luot?: "nhap" | "nop"; id?: string; clb?: string }): MucDanhSach {
  return {
    clb: o.clb ?? "Cờ vua",
    thuThach: { id: o.id ?? "t1", club_id: "c1", kind: "QUIZ", title: "x", duration_sec: 600, per_question_sec: 30, opens_at: iso(o.mo), closes_at: iso(o.dong), first_session_check: false },
    luot: o.luot ? { id: "l1", challenge_id: o.id ?? "t1", attempt_no: 1, submitted_at: o.luot === "nop" ? iso(T0) : null, retake_offered: false, deadline_at: iso(o.dong) } : null,
  };
}

describe("trangThaiThuThach", () => {
  const dong = T0 + 5 * H;
  it("chưa đến giờ mở", () => expect(trangThaiThuThach(muc({ mo: T0 + H, dong }), T0)).toBe("chuaMo"));
  it("đang mở, chưa làm", () => expect(trangThaiThuThach(muc({ mo: T0 - H, dong }), T0)).toBe("chuaLam"));
  it("đang mở, làm dở", () => expect(trangThaiThuThach(muc({ mo: T0 - H, dong, luot: "nhap" }), T0)).toBe("dangLam"));
  it("đã nộp", () => expect(trangThaiThuThach(muc({ mo: T0 - H, dong, luot: "nop" }), T0)).toBe("nop"));
  it("đã nộp vẫn là nộp dù quá hạn", () => expect(trangThaiThuThach(muc({ mo: T0 - 9 * H, dong: T0 - H, luot: "nop" }), T0)).toBe("nop"));
  it("quá hạn khi chưa làm", () => expect(trangThaiThuThach(muc({ mo: T0 - 9 * H, dong: T0 - H }), T0)).toBe("quaHan"));
  it("quá hạn khi làm dở", () => expect(trangThaiThuThach(muc({ mo: T0 - 9 * H, dong: T0 - H, luot: "nhap" }), T0)).toBe("quaHan"));
  it("đúng giờ đóng vẫn còn làm được", () => expect(trangThaiThuThach(muc({ mo: T0 - H, dong: T0 }), T0)).toBe("chuaLam"));
});

describe("tinhHan", () => {
  it("không có hạn hoặc hạn hỏng", () => {
    expect(tinhHan(null, T0)).toEqual({ loai: "khongHan" });
    expect(tinhHan("không phải ngày", T0)).toEqual({ loai: "khongHan" });
  });
  it("đã đóng", () => expect(tinhHan(iso(T0), T0)).toEqual({ loai: "dong" }));
  it("phút, giờ, ngày làm tròn lên", () => {
    expect(tinhHan(iso(T0 + 61_000), T0)).toEqual({ loai: "phut", so: 2 });
    expect(tinhHan(iso(T0 + 90 * 60_000), T0)).toEqual({ loai: "gio", so: 2 });
    expect(tinhHan(iso(T0 + 48 * H), T0)).toEqual({ loai: "ngay", so: 2 });
    expect(tinhHan(iso(T0 + 49 * H), T0)).toEqual({ loai: "ngay", so: 3 });
  });
});

describe("ngayGioVn", () => {
  it("giờ Việt Nam", () => expect(ngayGioVn("2026-12-12T18:30:00Z")).toBe("13/12 01:30"));
  it("chuỗi hỏng", () => expect(ngayGioVn("x")).toBe(""));
});

describe("gomViecCanLam: mọi tổ hợp phiếu x thử thách", () => {
  const dong = T0 + 5 * H;
  const phieu: TrangThaiPhieu[] = ["none", "draft", "submitted"];
  const cacLoai = {
    chuaLam: muc({ mo: T0 - H, dong }),
    dangLam: muc({ mo: T0 - H, dong, luot: "nhap" }),
    nop: muc({ mo: T0 - H, dong, luot: "nop" }),
    chuaMo: muc({ mo: T0 + H, dong }),
    quaHan: muc({ mo: T0 - 9 * H, dong: T0 - H }),
  };
  it("không có thử thách: chỉ còn phiếu", () => {
    expect(gomViecCanLam("none", null, [], T0).conLai).toBe(1);
    expect(gomViecCanLam("draft", null, [], T0).conLai).toBe(1);
    expect(gomViecCanLam("submitted", null, [], T0).conLai).toBe(0);
  });
  for (const ph of phieu) {
    for (const [ten, m] of Object.entries(cacLoai)) {
      it(`phiếu ${ph} + thử thách ${ten}`, () => {
        const v = gomViecCanLam(ph, iso(T0 + 3 * H), [m], T0);
        const viecMo = ten === "chuaLam" || ten === "dangLam" ? 1 : 0;
        expect(v.thuThach[0].trangThai).toBe(ten);
        expect(v.conLai).toBe((ph === "submitted" ? 0 : 1) + viecMo);
        expect(v.quaHan).toBe(ten === "quaHan" ? 1 : 0);
        expect(v.phieu).toBe(ph);
      });
    }
  }
  it("giữ thứ tự và tên CLB của danh sách thử thách", () => {
    const v = gomViecCanLam("submitted", null, [muc({ mo: T0 - H, dong, id: "a", clb: "A" }), muc({ mo: T0 - H, dong, id: "b", clb: "B" })], T0);
    expect(v.thuThach.map((t) => [t.id, t.clb])).toEqual([["a", "A"], ["b", "B"]]);
    expect(v.conLai).toBe(2);
  });
});

type Msg = Record<string, unknown>;
const dich = (m: Msg) => coGiu((khoa: string, p?: Record<string, string | number>) => {
  const s = khoa.split(".").reduce<unknown>((o, k) => (o as Msg | undefined)?.[k], m) as string | undefined;
  if (s === undefined) throw new Error(`thiếu khóa viecCanLam.${khoa}`);
  return Object.entries(p ?? {}).reduce((a, [k, v]) => a.replace(`{${k}}`, String(v)), s);
}).long;

describe("giao diện", () => {
  const dong = T0 + 5 * H;
  const dung = (m: Msg, ph: TrangThaiPhieu, ds: MucDanhSach[], han: string | null = iso(T0 + 3 * H)) =>
    renderToStaticMarkup(createElement(ViecCanLam, { viec: gomViecCanLam(ph, han, ds, T0), hrefDangKy: "#dang-ky", hrefThuThach: (id) => `/s/x/thu-thach/${id}`, tx: dich(m) }));
  for (const [ten, m] of [["vi", vi.viecCanLam], ["en", en.viecCanLam]] as const) {
    it(`${ten}: phiếu chưa nộp có nút đăng ký, thử thách đang mở có nút làm bài`, () => {
      const h = dung(m as Msg, "draft", [muc({ mo: T0 - H, dong, id: "t9" })]);
      expect(h).toContain('href="#dang-ky"');
      expect(h).toContain('href="/s/x/thu-thach/t9"');
      expect(h).toContain("2");
    });
    it(`${ten}: xong hết thì báo xong, không có nút`, () => {
      const h = dung(m as Msg, "submitted", [muc({ mo: T0 - H, dong, luot: "nop" })]);
      expect(h).toContain((m as Msg & { xong: string }).xong);
      expect(h).not.toContain('href="#dang-ky"');
      expect(h).toContain("✓");
    });
    it(`${ten}: thử thách chưa mở và quá hạn không có nút làm bài`, () => {
      const h = dung(m as Msg, "submitted", [muc({ mo: T0 + H, dong, id: "a" }), muc({ mo: T0 - 9 * H, dong: T0 - H, id: "b" })]);
      expect(h).not.toContain("thu-thach/a");
      expect(h).not.toContain("thu-thach/b");
    });
  }
});
