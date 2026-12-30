import { createElement } from "react";
import { coGiu } from "../src/i18n/giu_cho";
import { veChuoi as renderToStaticMarkup } from "./ve_co_loi_van";
import { describe, expect, it } from "vitest";
import CaiDatForm from "../src/components/thu_thach/CaiDatForm";
import CauHoiForm from "../src/components/thu_thach/CauHoiForm";
import vi from "../messages/vi.json";
import en from "../messages/en.json";
import type { ThuThach } from "../src/lib/thu_thach/du_lieu";
import type { CauHoi } from "../src/lib/thu_thach/ngan_hang";

type Msg = Record<string, unknown>;
const tra = (m: Msg, khoa: string): string | undefined => khoa.split(".").reduce<unknown>((o, k) => (o as Msg | undefined)?.[k], m) as string | undefined;
const dich = (m: Msg) => coGiu((khoa: string, p?: Record<string, string | number>) => {
  const s = tra(m, khoa);
  if (s === undefined) throw new Error(`thiếu khóa thuThach.${khoa}`);
  return Object.entries(p ?? {}).reduce((a, [k, v]) => a.replace(`{${k}}`, String(v)), s);
}).long;
const tv = dich(vi.thuThach as Msg);
const co = { clubId: "c-1", locale: "vi", org: "truong-a" };
const noop = () => {};

/** Các thẻ `<input|textarea|select ...>` thành bảng thuộc tính (thứ tự thuộc tính do React quyết định nên không so chuỗi). */
function the(h: string, loai = "input"): Record<string, string>[] {
  return [...h.matchAll(new RegExp(`<${loai}\\b([^>]*)>`, "g"))].map((m) => {
    const o: Record<string, string> = {};
    for (const a of m[1].matchAll(/([a-zA-Z-]+)(?:="([^"]*)")?/g)) o[a[1]] = a[2] ?? "";
    return o;
  });
}
const theo = (h: string, name: string, loai = "input") => the(h, loai).filter((x) => x.name === name);

const thuThach: ThuThach = {
  id: "ch-1", club_id: "c-1", kind: "QUIZ", title: "Thử <b>1</b>", duration_sec: 600, per_question_sec: 60, pass_mark: 6,
  opens_at: "2026-12-10T01:00:00Z", closes_at: "2026-12-12T13:00:00Z", mix: { easy: 4, medium: 3, hard: 1 }, first_session_check: true, fast_threshold_ms: null,
};

describe("CaiDatForm", () => {
  it("tạo mới: chọn loại, mặc định 10 phút, 60 giây, cơ cấu 4/4/2, gợi ý điểm đạt từ mốc đã khai", () => {
    const h = renderToStaticMarkup(createElement(CaiDatForm, { t: tv, action: noop, co, gia: null, khoa: false, diemDatGoiY: 7 }));
    expect(h).toContain('name="kind"');
    expect(h).toContain('value="QUIZ"');
    expect(h).toContain('value="MEDIA"');
    expect(h).toContain('name="clubId"');
    expect(h).toContain('name="locale"');
    expect(h).toContain('name="org"');
    expect(h).not.toContain('name="challengeId"');
    expect(theo(h, "phut")[0].value).toBe("10");
    expect(theo(h, "moiCau")[0].value).toBe("60");
    expect(theo(h, "diemDat")[0].value).toBe("7");
    for (const [n, v] of [["mixDe", "4"], ["mixVua", "4"], ["mixKho", "2"]] as const) expect(theo(h, n)[0].value).toBe(v);
    expect(h).toContain(vi.thuThach.cd.tao);
  });
  it("sửa: loại cố định (ẩn), giờ hiện theo giờ Việt Nam, ngưỡng rỗng, tên được thoát HTML", () => {
    const h = renderToStaticMarkup(createElement(CaiDatForm, { t: tv, action: noop, co, gia: thuThach, khoa: false }));
    expect(theo(h, "kind").map((x) => x.type)).toEqual(["hidden"]);
    expect(theo(h, "kind")[0].value).toBe("QUIZ");
    expect(h).toContain('name="challengeId"');
    expect(theo(h, "mo")[0].value).toBe("2026-12-10T08:00");
    expect(theo(h, "dong")[0].value).toBe("2026-12-12T20:00");
    expect(h).not.toContain("<b>1</b>");
    expect(h).toContain("&lt;b&gt;1&lt;/b&gt;");
    expect(h).toContain(vi.thuThach.cd.luu);
  });
  it("MEDIA không có cơ cấu độ khó hay ngưỡng nhanh", () => {
    const h = renderToStaticMarkup(createElement(CaiDatForm, { t: tv, action: noop, co, gia: { ...thuThach, kind: "MEDIA" }, khoa: false }));
    expect(h).not.toContain('name="mixDe"');
    expect(h).not.toContain('name="nguongNhanh"');
  });
  it("khóa: ô cấu hình bị vô hiệu, giờ đóng vẫn sửa được (gia hạn)", () => {
    const h = renderToStaticMarkup(createElement(CaiDatForm, { t: tv, action: noop, co, gia: thuThach, khoa: true }));
    expect(theo(h, "phut")[0]).toHaveProperty("disabled");
    expect(theo(h, "diemDat")[0]).toHaveProperty("disabled");
    expect(theo(h, "dong")[0]).not.toHaveProperty("disabled");
  });
});

const mcq: CauHoi = { id: "q-1", kind: "mcq", stem: "Câu <img src=x onerror=alert(1)>?", options: ["a", "b", "c"], difficulty: "hard", bankGroup: "G1", points: 2, sort: 4, key: { choice: 2 } };

describe("CauHoiForm", () => {
  it("trắc nghiệm: sáu ô lựa chọn, đúng một nhóm nút chọn đáp án đúng, đáp án đúng điền sẵn, nội dung bị thoát", () => {
    const h = renderToStaticMarkup(createElement(CauHoiForm, { t: tv, action: noop, co, challengeId: "ch-1", loai: "QUIZ", cau: mcq, khoa: false, hau: "q-1" }));
    expect([0, 1, 2, 3, 4, 5].map((i) => theo(h, `dapAn${i}`).length)).toEqual([1, 1, 1, 1, 1, 1]);
    const dung = theo(h, "dung");
    expect(dung.length).toBe(6);
    expect(dung.every((x) => x.type === "radio")).toBe(true);
    expect(dung.filter((x) => "checked" in x).map((x) => x.value)).toEqual(["2"]);
    expect(theo(h, "id")[0]).toMatchObject({ type: "hidden", value: "q-1" });
    expect(theo(h, "sort")[0].value).toBe("4");
    expect(h).not.toContain("<img");
    expect(h).toContain("&lt;img");
    expect(h).toContain(vi.thuThach.cau.luu);
  });
  it("câu mới: không có trường id; thiếu đáp án (không đọc được khóa) thì không chọn sẵn đáp án nào", () => {
    const h = renderToStaticMarkup(createElement(CauHoiForm, { t: tv, action: noop, co, challengeId: "ch-1", loai: "QUIZ", cau: { ...mcq, id: undefined, key: null }, khoa: false, hau: "moi" }));
    expect(h).not.toContain('name="id"');
    expect(theo(h, "dung").filter((x) => "checked" in x)).toEqual([]);
    expect(h).toContain(vi.thuThach.cau.them);
  });
  it("MEDIA: chỉ yêu cầu nộp bài, không có ô đáp án", () => {
    const h = renderToStaticMarkup(createElement(CauHoiForm, { t: tv, action: noop, co, challengeId: "ch-1", loai: "MEDIA", khoa: false, hau: "moi" }));
    expect(theo(h, "kind")[0]).toMatchObject({ type: "hidden", value: "upload" });
    expect(h).not.toContain('name="dapAn0"');
    expect(h).not.toContain('name="giaTri"');
  });
  it("khóa: mọi ô bị vô hiệu và không có nút lưu", () => {
    const h = renderToStaticMarkup(createElement(CauHoiForm, { t: tv, action: noop, co, challengeId: "ch-1", loai: "QUIZ", cau: mcq, khoa: true, hau: "q-1" }));
    expect(theo(h, "stem", "textarea")[0]).toHaveProperty("disabled");
    expect(the(h).filter((x) => x.type !== "hidden").every((x) => "disabled" in x)).toBe(true);
    expect(h).not.toContain(vi.thuThach.cau.luu);
  });
  it("không bao giờ in đáp án đúng thành chữ (chỉ chọn sẵn nút)", () => {
    const h = renderToStaticMarkup(createElement(CauHoiForm, { t: tv, action: noop, co, challengeId: "ch-1", loai: "QUIZ", cau: mcq, khoa: false, hau: "q-1" }));
    expect(h).not.toMatch(/đáp án đúng:|correct answer:/i);
  });
});

describe("messages thuThach", () => {
  it("cả hai ngôn ngữ dịch được mọi khóa mà thành phần dùng (không ném lỗi thiếu khóa)", () => {
    for (const m of [vi, en]) {
      const t = dich(m.thuThach as Msg);
      renderToStaticMarkup(createElement(CaiDatForm, { t, action: noop, co, gia: null, khoa: false }));
      renderToStaticMarkup(createElement(CaiDatForm, { t, action: noop, co, gia: thuThach, khoa: false }));
      renderToStaticMarkup(createElement(CauHoiForm, { t, action: noop, co, challengeId: "x", loai: "QUIZ", cau: mcq, khoa: false, hau: "a" }));
      renderToStaticMarkup(createElement(CauHoiForm, { t, action: noop, co, challengeId: "x", loai: "MEDIA", khoa: false, hau: "b" }));
    }
  });
  it("khóa trang soạn, xem thử và danh sách đều có chữ ở cả hai ngôn ngữ", () => {
    const khoaTrang = ["ds.title", "ds.lede", "ds.chuaCo", "ds.chuaTao", "ds.soan", "ds.tao", "ok.thuThachDaLuu", "ok.cauDaLuu", "ok.cauDaXoa", "ok.daNhap", "ok.thuThachDaXoa",
      "soan.title", "soan.lede", "soan.veDanhSach", "soan.chuaDuyet", "soan.khoaGiaiDoan", "soan.daKhoa", "soan.thieuKhoaDichVu", "soan.caiDat", "soan.tinhTrang", "soan.dem",
      "soan.nganHangDu", "soan.nganHangChuaDu", "soan.loiCauSo", "soan.xemThu", "soan.xuat", "soan.nganHang", "soan.xoaCau", "soan.themCau", "soan.nhap", "soan.nhapHint", "soan.tep",
      "soan.nhapNut", "soan.xoaThuThach", "meo.title", "meo.hoiCachHieu", "meo.mucDo", "meo.bienThe", "meo.ngan", "xem.title", "xem.lede", "xem.quayLai", "xem.boKhac",
      "xem.khongGhi", "xem.nganHangChuaDu", "xem.dauBai", "xem.dienSo", "xem.nopMedia", "loaiThuThach.QUIZ", "loaiThuThach.MEDIA", "doKho.easy", "doKho.medium", "doKho.hard"];
    for (const m of [vi, en]) for (const k of khoaTrang) expect(tra(m.thuThach as Msg, k), k).toBeTruthy();
  });
  it("nhắc đúng câu của FA §7.1 cho học sinh", () => {
    expect(vi.thuThach.xem.dauBai).toBe("Điểm bài này quyết định thứ tự xét vào câu lạc bộ.");
  });
});
