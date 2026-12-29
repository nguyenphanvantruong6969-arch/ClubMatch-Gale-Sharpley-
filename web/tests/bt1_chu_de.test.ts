/** BT1: chủ đề câu lạc bộ và hình của nó (DESIGN.md, luật V1 đến V4, V9, V10). */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import HinhChuDe from "@/components/xem_truoc/HinhChuDe";
import { SCENARIOS } from "@/lib/demo/scenarios";
import type { Rest } from "@/lib/db/rest";
import { docFlash, UUID } from "@/lib/portal/dieu_huong";
import { CHU_DE, docChuDe, docFormChuDe, goiYChuDe, laChuDe } from "@/lib/xem_truoc/chu_de";
import { coHinhChuDe } from "@/lib/xem_truoc/du_lieu";
import { HINH_CHU_DE } from "@/lib/xem_truoc/hinh_chu_de";

const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const ID = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

describe("BT1 danh sách chủ đề", () => {
  it("mỗi chủ đề có một hình riêng và tên ở hai ngôn ngữ; mã đúng dạng mà CSDL nhận", () => {
    expect(Object.keys(HINH_CHU_DE).sort()).toEqual([...CHU_DE].sort());
    expect(new Set(Object.values(HINH_CHU_DE).map(([, net]) => net)).size).toBe(CHU_DE.length);
    for (const m of [vi, en]) {
      expect(Object.keys(m.hocKy.chuDe.ten).sort()).toEqual([...CHU_DE].sort());
      expect(new Set(Object.values(m.hocKy.chuDe.ten)).size).toBe(CHU_DE.length);
    }
    expect(Object.keys(vi.hocKy.chuDe)).toEqual(Object.keys(en.hocKy.chuDe));
    for (const ma of CHU_DE) expect(ma).toMatch(/^[a-z_]{2,30}$/);
    expect(docFlash({ ok: "daLuuChuDe" })).toEqual({ ok: "daLuuChuDe", params: {} });
  });

  it("giữ giấy phép MIT của Phosphor cạnh hình, không thêm gói biểu tượng", () => {
    const s = doc("src/lib/xem_truoc/hinh_chu_de.ts");
    expect(s).toContain("Copyright (c) 2023 Phosphor Icons");
    expect(s).toContain("The above copyright notice and this permission notice shall be included");
    expect(doc("package.json")).not.toMatch(/phosphor|lucide|heroicons|tabler/);
  });
});

describe("BT1 gợi ý theo tên", () => {
  it.each([
    ["Bóng rổ", "bong_ro"], ["CLB Bóng Đá Nữ", "bong_da"], ["Lập trình robot", "robot"], ["English Debate Club", "tranh_bien"],
    ["Tiếng Anh giao tiếp", "tieng_anh"], ["Khoa học máy tính", "lap_trinh"], ["Nghiên cứu khoa học liên môn", "khoa_hoc"],
    ["Cờ vua", "co_vua"], ["Múa hiện đại", "nhay"], ["Văn học", "doc_sach"], ["Bong ro nam", "bong_ro"], ["Ca\u0302\u0300u lo\u0302ng", "cau_long"],
  ])("%s", (ten, ma) => expect(goiYChuDe(ten)).toBe(ma));

  it.each(["An toàn giao thông", "Hoạt động toàn trường", "Startup", "Partner", "Kỹ năng sống", "", "An toan giao thong"])("không đoán bừa: %s", (ten) => expect(goiYChuDe(ten)).toBeNull());
});

describe("BT1 đọc và ghi", () => {
  const rest = (kq: unknown) => ({ select: async () => kq }) as unknown as Rest;

  it("chưa chạy migration thì null; mã lạ coi như chưa chọn", async () => {
    expect(await docChuDe(rest({ ok: false, data: null, errors: [{ code: "loi_chung", params: {} }] }), [ID(1)])).toBeNull();
    const m = await docChuDe(rest({ ok: true, errors: [], data: [{ club_id: "a", chu_de: "robot" }, { club_id: "b", chu_de: "la_hoac" }, { club_id: "c", chu_de: null }] }), ["a", "b", "c"]);
    expect([...(m ?? [])]).toEqual([["a", "robot"]]);
  });

  it("biểu mẫu nhiều câu lạc bộ: đủ cặp, đúng dạng, nếu không thì bỏ cả lần gửi", () => {
    const f = (o: [string, string][]) => { const x = new FormData(); for (const [c, m] of o) { x.append("clb", c); x.append("chu_de", m); } return x; };
    expect(docFormChuDe(f([[ID(1), "robot"], [ID(2), ""]]), UUID)).toEqual({ p_club: [ID(1), ID(2)], p_chu_de: ["robot", ""] });
    for (const sai of [f([]), f([["x", "robot"]]), f([[ID(1), "robot"], [ID(2), "<svg>"]])]) expect(docFormChuDe(sai, UUID)).toBeNull();
    const thieu = f([[ID(1), "robot"]]);
    thieu.append("clb", ID(2));
    expect(docFormChuDe(thieu, UUID)).toBeNull();
  });
});

describe("BT1 hình trên trang", () => {
  const ve = (chuDe?: string | null) => renderToStaticMarkup(createElement(HinhChuDe, { chuDe }));

  it("hình trang trí với trình đọc màn hình; chưa có chủ đề hay mã lạ thì hình trung tính", () => {
    expect(ve("robot")).toContain(HINH_CHU_DE.robot[1]);
    expect(ve("robot")).toContain('aria-hidden="true"');
    for (const x of [undefined, null, "la_hoac"]) expect(ve(x)).toBe(ve("khac"));
    expect(laChuDe("toString")).toBe(false);
  });

  it("không câu lạc bộ nào có chủ đề thì không vẽ hình cho cả danh sách", () => {
    expect(coHinhChuDe([null, undefined, "la_hoac"])).toBe(false);
    expect(coHinhChuDe([null, "toan"])).toBe(true);
  });

  it("trang Chạy thử (TD3): mỗi câu lạc bộ thử có hình riêng, dựng ở máy chủ nên gói của phần thử không mang cả bộ hình", () => {
    const trang = doc("src/app/[locale]/demo/page.tsx"), thu = doc("src/components/trang/HocSinhDemo.tsx");
    const cap = [...trang.matchAll(/(\w+): <HinhChuDe chuDe="(\w+)" \/>/g)].map((m) => [m[1], m[2]]);
    expect(cap.map(([id]) => id).sort()).toEqual(SCENARIOS.find((s) => s.id === "co-ban")!.clubs.map((c) => c.id).sort());
    for (const [, ma] of cap) expect(laChuDe(ma)).toBe(true);
    expect(new Set(cap.map(([, ma]) => ma)).size).toBe(cap.length);
    expect(thu).toContain("{hinh[c.id]}");
    expect(thu).not.toMatch(/import .*(HinhChuDe|hinh_chu_de)/);
  });

  it("hàng đăng ký không còn hình hay chữ cái đầu tên (NH3); hình ở trang khác không bị giấu, không khung sau hình", () => {
    const form = doc("src/components/dang_ky/DangKyForm.tsx"), css = doc("src/app/globals.css");
    // NH3 (Truong, 2026-12-29): duyệt bản mẫu danh sách một dòng, bỏ hình ở phiếu đăng ký.
    expect(form).not.toContain("HinhChuDe");
    expect(form + css).not.toContain("tile-mark");
    const luat = [...css.matchAll(/([^{}]*\.hinh-cd[^{}]*)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]]);
    expect(luat.length).toBeGreaterThanOrEqual(2); // NH3: hai luật hình của phiếu đăng ký đi cùng hình
    for (const [chon, than] of luat) {
      expect(than, chon).not.toMatch(/display: none|background|border/);
      if (than.includes("--action")) expect(chon).toContain('[aria-pressed="true"]');
    }
  });
});
