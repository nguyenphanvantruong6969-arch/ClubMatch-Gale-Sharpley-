/** TH1: trang chủ học sinh sau công bố. Dữ liệu MÔ PHỎNG. */
import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { prerender } from "react-dom/static";
import { createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import en from "../messages/en.json";
import viMsg from "../messages/vi.json";
import { bayGioVN, gomBuoi, laSauCongBo, ngayToi } from "../src/lib/hoc_sinh/trang_chu";
import { GIAI_DOAN } from "../src/lib/hoc_ky/giai_doan";
import { docTrangDangKy } from "../src/lib/dang_ky/du_lieu";
import { DAI, restGia, type Canh } from "./fixtures/th1";

vi.mock("next-intl/server", () => ({
  getMessages: async () => ({}),
  getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) =>
    createTranslator({ locale, messages: (locale === "en" ? en : viMsg) as never, namespace: namespace as never }),
}));

import ClbCuaBan from "../src/components/hoc_sinh/ClbCuaBan";

// Thứ Sáu 2026-09-18, 16:00 giờ Việt Nam.
const BAY = new Date("2026-09-18T09:00:00Z");

describe("phase table", () => {
  it("only published phases and ARCHIVED replace the registration page", () => {
    expect(GIAI_DOAN.filter(laSauCongBo)).toEqual(["PUBLISHED", "APPEAL", "MONITORING", "ARCHIVED"]);
  });
});

describe("ngayToi", () => {
  const l = { tu: "2026-09-01", den: "2026-12-31", thu: 5, ket_thuc: "17:00" };
  const luc = (iso: string, them = {}) => ngayToi({ ...l, ...them }, new Date(iso));

  it("reads the date in Vietnam time", () => {
    expect(bayGioVN(new Date("2026-09-17T17:30:00Z"))).toEqual({ ngay: "2026-09-18", gio: "00:30" });
  });
  it("today counts until the end time", () => {
    expect(luc("2026-09-18T09:00:00Z")).toEqual({ loai: "ngay", ngay: "2026-09-18" });
    expect(luc("2026-09-18T10:00:00Z")).toEqual({ loai: "ngay", ngay: "2026-09-25" });
  });
  it("no time: today counts all day", () => {
    expect(luc("2026-09-18T16:00:00Z", { ket_thuc: null })).toEqual({ loai: "ngay", ngay: "2026-09-18" });
  });
  it("before the term shows the first date", () => {
    expect(luc("2026-08-01T00:00:00Z")).toEqual({ loai: "ngay", ngay: "2026-09-04" });
  });
  it("after the last session the term has ended", () => {
    expect(luc("2027-01-02T00:00:00Z")).toEqual({ loai: "het" });
    expect(luc("2026-12-25T11:00:00Z")).toEqual({ loai: "het" });
  });
  it("bad calendar gives no date", () => {
    expect(luc("2026-09-18T09:00:00Z", { thu: 9 })).toEqual({ loai: "khong" });
  });
});

describe("gomBuoi", () => {
  const vao = {
    ngay: [{ id: "d1", label: "Thứ Sáu" }, { id: "d2", label: "Thứ Hai" }],
    dong: [{ day_id: "d1", club_id: "c1" }, { day_id: "d2", club_id: null }],
    clb: { c1: { name: "Guitar" } }, doi: [], lich: null, phong: [], bay: BAY,
  };
  it("no calendar: day label only", () => {
    const [a] = gomBuoi(vao).filter((x) => x.day_id === "d1");
    expect([a.nhan, a.thu, a.toi.loai, a.phong]).toEqual(["Thứ Sáu", null, "khong", null]);
  });
  it("shows the seat held now", () => {
    const r = gomBuoi({ ...vao, doi: [{ id: 1, day_id: "d1", club_id: "c2", ly_do: "admin_doi", at: "" }] });
    expect(r.find((x) => x.day_id === "d1")?.club).toEqual({ id: "c2", ten: null });
  });
  it("uses the calendar seat when changes cannot be read", () => {
    const lich = { tu: "2026-09-01", den: "2026-12-31", muc: [{ day_id: "d1", label: "Thứ Sáu", thu: 5, bat_dau: "15:30", ket_thuc: "17:00", club_id: "c2", club_name: "Bóng rổ", vai: "hoc_sinh" as const }] };
    const r = gomBuoi({ ...vao, doi: null, lich, phong: [{ club_id: "c2", ngay: "2026-09-18", dia_diem: "A204" }] });
    expect(r[0]).toMatchObject({ day_id: "d1", club: { id: "c2", ten: "Bóng rổ" }, phong: "A204" });
  });
});

async function dung(k: Canh, lang: "vi" | "en" = "vi", goi: string[] = [], bay = BAY): Promise<string> {
  const noi = await ClbCuaBan({ locale: lang, org: "thpt-mau", orgId: "o", rest: restGia(k, goi), termId: "t1", phase: k.phase as never, khaoSat: null, bay });
  const { prelude } = await prerender(noi as ReactNode);
  return new Response(prelude).text();
}
const dem = (s: string, mau: string) => s.split(mau).length - 1;

describe("page", () => {
  it("shows club, weekday and time, next date and room", async () => {
    const h = await dung({ phase: "PUBLISHED", phong: [{ club_id: "c1", ngay: "2026-09-18", dia_diem: "Phòng A204" }] });
    for (const s of ["Guitar", "Thứ Sáu 15:30–17:00", "Hôm nay 18/9", "Phòng A204", "/s/thpt-mau/ket-qua"]) expect(h).toContain(s);
    expect(h).not.toContain("btn-primary");
    expect(h).not.toContain("Chưa có thông tin");
  });
  it("moved student sees the new club", async () => {
    const h = await dung({ phase: "MONITORING", doi: [{ day: "d1", club: "c2" }] });
    expect(h).toContain("Bóng rổ");
    expect(h).not.toContain("Guitar");
  });
  it("a day without a club leads to the open round with one filled button", async () => {
    const h = await dung({ phase: "PUBLISHED", cho: [{ day: "d1", club: "c1" }, { day: "d2", club: null }], vong2: { day: "d2" } });
    expect(h).toContain("Chưa có câu lạc bộ");
    expect(h).toContain("/s/thpt-mau/vong-2");
    expect(dem(h, "btn-primary")).toBe(1);
  });
  it("a day without a club and nothing open leads to the result page", async () => {
    const h = await dung({ phase: "PUBLISHED", cho: [{ day: "d2", club: null }] });
    expect(h).toContain("Xem lý do");
  });
  it("seat offer comes first and keeps one filled button", async () => {
    const h = await dung({ phase: "APPEAL", loiMoi: true, vong2: { day: "d2" }, cho: [{ day: "d1", club: null }, { day: "d2", club: null }] });
    expect(dem(h, "btn-primary")).toBe(1);
    expect(h.indexOf("ket-qua#danh-sach-cho")).toBeLessThan(h.indexOf("hang-ds"));
  });
  it("an offer names club, day and deadline, earliest first, without a second link in the row", async () => {
    const h = await dung({
      phase: "PUBLISHED", cho: [{ day: "d1", club: null }, { day: "d2", club: null }],
      loiMoi: [{ id: "a", club: "c3", day: "d2", het: "2026-09-20T08:30:00Z" }, { id: "b", club: "c2", day: "d1", het: "2026-09-19T08:30:00Z" }],
    });
    expect(h).toContain("Bóng rổ vừa có chỗ vào buổi Thứ Sáu.");
    // NM10: hạn đứng trên dòng lớn riêng, ngay dưới lời mời của nó.
    expect(h).toMatch(/Bóng rổ vừa có chỗ.*?Hãy trả lời trước.*?class="moi-han">15:30 19\/09\/2026.*?Tiếng Anh giao tiếp vừa có chỗ/);
    expect(h).toContain("Tiếng Anh giao tiếp vừa có chỗ vào buổi Thứ Hai.");
    expect(h.indexOf("Bóng rổ vừa có chỗ")).toBeLessThan(h.indexOf("Tiếng Anh giao tiếp vừa có chỗ"));
    expect(dem(h, "#danh-sach-cho")).toBe(1);
    expect(dem(h, "btn-primary")).toBe(1);
  });
  it("without a calendar the days follow the week, not the label", async () => {
    const h = await dung({ phase: "PUBLISHED", lich: null, cho: [{ day: "d1", club: "c1" }, { day: "d2", club: "c2" }, { day: "d3", club: "c3" }] });
    expect(h.indexOf("Thứ Hai")).toBeLessThan(h.indexOf("Thứ Tư"));
    expect(h.indexOf("Thứ Tư")).toBeLessThan(h.indexOf("Thứ Sáu"));
  });
  it("says today and tomorrow", async () => {
    expect(await dung({ phase: "PUBLISHED" })).toContain("Hôm nay 18/9");
    expect(await dung({ phase: "PUBLISHED" }, "vi", [], new Date("2026-09-17T09:00:00Z"))).toContain("Ngày mai 18/9");
    expect(await dung({ phase: "PUBLISHED", cho: [{ day: "d2", club: "c2" }] })).toContain("Buổi tới 21/9");
  });
  it("no calendar leaves date and time out without an error", async () => {
    const h = await dung({ phase: "PUBLISHED", lich: null });
    expect(h).toContain("Thứ Sáu");
    expect(h).not.toContain("15:30");
    expect(h).not.toContain("notice-err");
  });
  it("after the term the sessions have ended", async () => {
    expect(await dung({ phase: "MONITORING", lich: { tu: "2026-01-01", den: "2026-05-31" } })).toContain("đã kết thúc");
  });
  it("missing room function only hides rooms", async () => {
    const h = await dung({ phase: "PUBLISHED", loi: ["buoi_toi_cua_toi"] });
    expect(h).toContain("Guitar");
    expect(h).not.toContain("notice-err");
  });
  it("failed result read says so and keeps the links", async () => {
    const h = await dung({ phase: "PUBLISHED", loi: ["ket_qua_cong_bo"] });
    expect(h).toContain("Chưa tải được kết quả");
    expect(h).toContain("/s/thpt-mau/ket-qua");
    expect(h).not.toContain("Guitar");
  });
  it("failed seat changes still show the current seat", async () => {
    expect(await dung({ phase: "PUBLISHED", doi: [{ day: "d1", club: "c2" }], loi: ["placement_change"] })).toContain("Bóng rổ");
  });
  it("a club moved to without calendar gets its name", async () => {
    expect(await dung({ phase: "PUBLISHED", lich: null, doi: [{ day: "d1", club: "c9" }], tenClb: { c9: DAI } })).toContain(DAI);
  });
  it("counts unread messages and does not mark them read", async () => {
    const goi: string[] = [];
    const h = await dung({ phase: "PUBLISHED", thongBao: 2 }, "en", goi);
    expect(h).toContain("2 new club messages");
    expect(goi).not.toContain("da_xem_thong_bao_clb");
  });
  it("ARCHIVED is a quiet line with a link and no next session", async () => {
    const goi: string[] = [];
    const h = await dung({ phase: "ARCHIVED" }, "vi", goi);
    expect(h).toContain("/s/thpt-mau/ket-qua");
    expect(h).not.toContain("Buổi tới");
    expect(goi).toEqual(["viec_ban_can_su"]);
  });
});

describe("reads", () => {
  it("skips registration reads after publication", async () => {
    const goi: string[] = [];
    await docTrangDangKy(restGia({ phase: "PUBLISHED" }, goi), "o", laSauCongBo);
    expect(goi).toEqual(["term"]);
  });
});

describe("copy", () => {
  const khoa = (o: unknown, truoc = ""): string[] =>
    Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => (typeof v === "string" ? [`${truoc}${k}`] : khoa(v, `${truoc}${k}.`)));
  it("vi and en have the same keys", () => {
    expect(khoa(en.hocKy.clbCuaBan)).toEqual(khoa(viMsg.hocKy.clbCuaBan));
  });
  it("no middle dot and no «em»", () => {
    for (const s of [...Object.values(viMsg.hocKy.clbCuaBan), viMsg.hocKy.buoi.diaDiemGoiY]) {
      expect(s).not.toContain("\u00b7");
      expect(s).not.toMatch(/(^|\s)[Ee]m(\s|$)/);
    }
  });
  it("first student tab is renamed", () => {
    expect([viMsg.congTab.hs.dangKy, en.congTab.hs.dangKy]).toEqual(["Câu lạc bộ", "Clubs"]);
    expect(readFileSync("src/components/ket_qua/DaiKetQua.tsx", "utf8")).toContain("dai-ket-qua");
  });
});
