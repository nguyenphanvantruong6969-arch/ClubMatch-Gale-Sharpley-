import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import LamBai, { type ThuThachHs } from "../src/components/lam_bai/LamBai";
import en from "../messages/en.json";
import vi from "../messages/vi.json";

const ttQuiz: ThuThachHs = { id: "c1", kind: "QUIZ", title: "Thử <b>1</b>", durationSec: 600, perQuestionSec: 60, firstSessionCheck: false, closesAt: "2026-12-12T13:00:00Z" };
const ttMedia: ThuThachHs = { ...ttQuiz, kind: "MEDIA", perQuestionSec: null, title: "" };
const ve = (m: typeof vi, p: Partial<Parameters<typeof LamBai>[0]> = {}) =>
  renderToStaticMarkup(
    createElement(NextIntlClientProvider, { locale: "vi", messages: m as never } as never, createElement(LamBai, { thuThach: ttQuiz, luot: null, clbTen: "CLB <i>Robot</i>", choBatDau: true, ...p })),
  );

describe("LamBai: màn hình ban đầu (chưa gọi mạng)", () => {
  it("giới thiệu: câu quyết định thứ tự xét, thời gian, giới hạn câu, một lần, mất mạng, nút bắt đầu; tên được thoát HTML", () => {
    const h = ve(vi);
    expect(h).toContain(vi.lamBai.gioiThieu.quyetDinh);
    expect(h).toContain("Thời gian làm bài: 10 phút.");
    expect(h).toContain("Mỗi câu tối đa 60 giây.");
    expect(h).toContain(vi.lamBai.gioiThieu.motLan);
    expect(h).toContain(vi.lamBai.gioiThieu.matMang);
    expect(h).toContain(vi.lamBai.gioiThieu.batDau);
    expect(h).not.toContain("<b>1</b>");
    expect(h).not.toContain("<i>Robot</i>");
    expect(h).toContain("&lt;b&gt;1&lt;/b&gt;");
    expect(h).not.toContain(vi.lamBai.gioiThieu.buoiDau);
  });
  it("cờ first_session_check hiện thông báo buổi sinh hoạt đầu", () => {
    expect(ve(vi, { thuThach: { ...ttQuiz, firstSessionCheck: true } })).toContain("Buổi sinh hoạt đầu có phần thử nhanh tương tự.");
  });
  it("MEDIA: nói rõ quay video dưới 30 giây hoặc chụp ảnh, không nhắc giới hạn câu", () => {
    const h = ve(vi, { thuThach: ttMedia });
    expect(h).toContain(vi.lamBai.gioiThieu.media);
    expect(h).not.toContain("Mỗi câu tối đa");
  });
  it("ngoài thời gian: không có nút bắt đầu, có lời giải thích", () => {
    const h = ve(vi, { choBatDau: false });
    expect(h).not.toContain(vi.lamBai.gioiThieu.batDau);
    expect(h).toContain(vi.lamBai.gioiThieu.chuaMo);
  });
  it("lượt dở dang: đang tải để làm tiếp (không hiện nút bắt đầu)", () => {
    const h = ve(vi, { luot: { id: "a1", attemptNo: 1, submitted: false, retakeOffered: false } });
    expect(h).toContain(vi.lamBai.lam.dangTai);
    expect(h).not.toContain(vi.lamBai.gioiThieu.batDau);
  });
  it("đã nộp: xác nhận, không còn nút bắt đầu; được mời làm lại thì có nút làm lại", () => {
    const xong = ve(vi, { luot: { id: "a1", attemptNo: 1, submitted: true, retakeOffered: false } });
    expect(xong).toContain(vi.lamBai.daNop.title);
    expect(xong).not.toContain(vi.lamBai.daNop.lamLai);
    const lai = ve(vi, { luot: { id: "a1", attemptNo: 1, submitted: true, retakeOffered: true } });
    expect(lai).toContain(vi.lamBai.daNop.lamLaiTitle);
    expect(lai).toContain(">" + vi.lamBai.daNop.lamLai + "<");
  });
});

describe("messages lamBai", () => {
  const nguon = readFileSync(new URL("../src/components/lam_bai/LamBai.tsx", import.meta.url), "utf-8");
  const khoa = [...new Set([...nguon.matchAll(/\bt(?:\.giu)?\("([a-zA-Z.]+)"/g)].map((m) => m[1]))];
  const tra = (m: unknown, k: string) => k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown> | undefined)?.[p], m);
  it("quét được đủ khóa (chống quét rỗng)", () => expect(khoa.length).toBeGreaterThan(30));
  it.each([["vi", vi], ["en", en]] as const)("%s: mọi khóa mà LamBai dùng đều có chữ", (_n, m) => {
    const thieu = khoa.filter((k) => typeof tra(m.lamBai, k) !== "string" || !tra(m.lamBai, k));
    expect(thieu).toEqual([]);
  });
  it.each([["vi", vi], ["en", en]] as const)("%s: đủ câu chữ cho mọi mã lỗi học sinh có thể gặp", (_n, m) => {
    const ma = ["khong_ket_noi", "khong_dang_nhap", "khong_du_quyen", "chua_mo_thu_thach", "khong_co_thu_thach", "ngoai_thoi_gian", "da_lam_thu_thach", "ngan_hang_thieu",
      "het_gio", "het_gio_cau", "da_nop", "sai_thu_tu", "da_tra_loi", "dap_an_khong_hop_le", "cau_khong_thuoc_bai", "qua_han_nop", "media_khong_hop_le", "media_qua_lon",
      "media_qua_dai", "tai_len_loi", "du_lieu_sai", "tep_khong_hop_le", "chua_cau_hinh", "loi_chung"];
    expect(ma.filter((k) => !(m.lamBai.loi as Record<string, string>)[k])).toEqual([]);
  });
  it("câu nhắc trả lời nhanh đúng chữ của FA §7.2", () => {
    expect(vi.lamBai.lam.nhacNhanh).toBe("Trả lời rất nhanh – hãy đọc kỹ câu hỏi.");
  });
  it("không có số liệu mô phỏng trình bày như sự thật (không có dấu phần trăm)", () => {
    for (const m of [vi, en]) expect(JSON.stringify(m.lamBai)).not.toContain("%");
  });
});
