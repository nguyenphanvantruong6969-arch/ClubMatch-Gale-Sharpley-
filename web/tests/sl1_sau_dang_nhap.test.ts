/** SL1: các lỗi thấy khi đi thử trọn một học kỳ. Phần chạy trên Next và Chromium thật nằm ở `scripts/kiem-trang-cong.mjs` (web.yml). */
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createElement, type ReactElement, type ReactNode } from "react";
import { veChuoi as renderToStaticMarkup } from "./ve_co_loi_van";
import { createTranslator, NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import FlashView from "../src/components/hoc_ky/Flash";
import NhatKyBang from "../src/components/nhat_ky/NhatKyBang";
import Button from "../src/components/ui/Button";
import DangKyForm from "../src/components/dang_ky/DangKyForm";
import { GIAI_DOAN } from "../src/lib/hoc_ky/giai_doan";
import { dungLaiPhieu } from "../src/lib/hoc_ky/phieu_dang_ky";
import { docFlash, urlVoiFlash } from "../src/lib/portal/dieu_huong";
import { coGiu } from "../src/i18n/giu_cho";
import en from "../messages/en.json";
import viMsg from "../messages/vi.json";

vi.mock("@/app/[locale]/s/[org]/actions", () => ({ luuDangKy: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {} }) }));
vi.mock("@/i18n/navigation", () => ({ Link: (p: { children: ReactNode }) => createElement("a", null, p.children) }));

const WEB = fileURLToPath(new URL("..", import.meta.url));
const BO = [["vi", viMsg], ["en", en]] as const;

describe("lỗi 1: thành phần dùng ở trang máy chủ không được tự gắn hàm", () => {
  const nut = (p: Record<string, unknown>) => (Button as (p: Record<string, unknown>) => ReactElement<{ onClick?: unknown; "aria-disabled"?: unknown }>)({ children: "Gửi", ...p });
  it("nút thường không có onClick, nên trang máy chủ dùng được", () => expect(nut({ type: "submit" }).props.onClick).toBeUndefined());
  it("đang xử lý vẫn chặn bấm lặp; việc của người gọi vẫn chạy", () => {
    const chan = vi.fn();
    (nut({ pending: true, onClick: () => { throw new Error("không được chạy"); } }).props.onClick as (e: unknown) => void)({ preventDefault: chan });
    expect(chan).toHaveBeenCalledOnce();
    const lam = vi.fn();
    (nut({ onClick: lam }).props.onClick as (e: unknown) => void)({});
    expect(lam).toHaveBeenCalledOnce();
  });
  it("tệp không có «use client» thì không viết onClick, onChange...", () => {
    const sai = readdirSync(`${WEB}src`, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx") && f !== "components/ui/Button.tsx").filter((f) => {
      const s = readFileSync(`${WEB}src/${f}`, "utf8");
      return !/^\s*["']use client["']/m.test(s.slice(0, 600)) && /\son[A-Z]\w*=\{/.test(s);
    });
    expect(sai).toEqual([]);
  });
});

describe("lỗi 2: tham số của lời báo đi qua địa chỉ còn nguyên", () => {
  const quaUrl = (f: Parameters<typeof urlVoiFlash>[1]) => docFlash(Object.fromEntries(new URL(urlVoiFlash("https://x.test/a", f)).searchParams));
  it.each(BO)("%s: chuyển giai đoạn gọi đúng tên giai đoạn, không ra mã thô", (locale, m) => {
    const t = createTranslator({ locale, messages: m as never, namespace: "hocKy" as never }) as unknown as ((k: string, v?: object) => string) & { has: (k: string) => boolean };
    for (const g of GIAI_DOAN) {
      const h = renderToStaticMarkup(createElement(FlashView, { flash: quaUrl({ ok: "ketQuaChuyen", params: { giaiDoan: g } }), t: coGiu(t).long, coMa: (k) => t.has(k) }));
      expect(h).toContain((m.hocKy.giaiDoanTrongCau as Record<string, string>)[g]);
      expect(h).not.toContain("ketQuaChuyen");
    }
  });
  it.each(BO)("%s: mọi tham số có trong câu báo xong và báo lỗi đều qua được", (_, m) => {
    const ten = new Set<string>();
    const di = (o: object) => Object.values(o).forEach((v: unknown) => {
      if (typeof v === "string") for (const x of v.matchAll(/\{\s*(\w+)\s*[,}]/g)) ten.add(x[1]);
      else if (v && typeof v === "object") di(v);
    });
    [m.hocKy.chiTiet, m.hocKy.loi, m.thanhVien, m.thuThach.ok].forEach(di);
    expect(ten.has("giaiDoan")).toBe(true);
    for (const k of ten) expect(quaUrl({ ok: "ketQuaLuu", params: { [k]: 1 } })).toEqual({ ok: "ketQuaLuu", params: { [k]: 1 } });
  });
});

describe("lỗi 3: thanh nút dính đáy đứng trên bảng cookie", () => {
  it("mọi thanh dính đáy của trang chừa đúng chiều cao bảng cookie", () => {
    const css = readFileSync(`${WEB}src/app/globals.css`, "utf8");
    for (const lop of ["action-bar", "demo-dock"]) expect(new RegExp(`\\.${lop} \\{[^}]*inset-block-end: var\\(--cookie-cao, 0px\\)`).test(css), lop).toBe(true);
  });
  it("hiệu ứng vào trang không dịch chuyển trang có thanh dính đáy (phần tử đang dịch chuyển kéo thanh xuống cuối trang)", () => {
    const css = readFileSync(`${WEB}src/app/motion.css`, "utf8");
    expect(css).toMatch(/main > :has\(\.action-bar\) \{ animation-name: cm-page-fade; \}/);
    expect(/@keyframes cm-page-fade \{([^}]*)\}/.exec(css)?.[1]).toMatch(/^ from \{ opacity: 0\.4; $/);
  });
});

describe("lỗi 6: nhật ký gọi tên cột bằng chữ thường ngày", () => {
  it.each(BO)("%s: created_at và student_code có tên đọc được", (locale, m) => {
    const t = createTranslator({ locale, messages: m as never, namespace: "nhatKy" as never }) as unknown as ((k: string, v?: object) => string) & { has: (k: string) => boolean };
    const ve = (after: object) => renderToStaticMarkup(createElement(NhatKyBang, {
      dong: [{ id: 1, actor_id: null, action: "insert", entity: "membership", entity_id: null, before: null, after, at: "2026-12-20T02:00:00Z" }],
      loc: { action: "", tu: "", den: "", trang: 1 }, coTrangSau: false, hrefTruoc: null, hrefSau: null, tx: coGiu(t).long, coMa: (k) => t.has(k),
    }));
    const h = ve({ created_at: "2026-12-20", student_code: "HS001" });
    expect(h).toContain(`<strong>${m.nhatKy.cot.created_at}</strong>`);
    expect(h).toContain(`<strong>${m.nhatKy.cot.student_code}</strong>`);
    expect(h).not.toMatch(/created_at|student_code/);
    expect(ve({ cot_moi_chua_dat_ten: 1 })).toContain(m.nhatKy.maKhac.replace("{ma}", "cot_moi_chua_dat_ten"));
  });
  it("không tên cột nào còn giống mã", () => {
    for (const [, m] of BO) for (const v of Object.values(m.nhatKy.cot)) expect(v).not.toMatch(/_|^[a-z]/);
  });
});

describe("lỗi 7: chưa chọn câu lạc bộ thì chưa đi tiếp", () => {
  const NGAY = [{ id: "d1", label: "Thứ Sáu" }];
  const CLB = [{ id: "c1", day_id: "d1", name: "Guitar", type: "LIMITED" as const, description: "", room_capacity: null }];
  // eslint-disable-next-line react/no-children-prop -- tệp .ts: kiểu bắt `children` nằm trong props
  const ve = (o: { clb?: typeof CLB; daChon?: boolean }, m: typeof viMsg = viMsg, locale = "vi") => renderToStaticMarkup(createElement(NextIntlClientProvider, {
    locale, messages: m as never, timeZone: "Asia/Ho_Chi_Minh",
    children: createElement(DangKyForm, { termId: "t", ngay: NGAY, clb: o.clb ?? CLB, ban: dungLaiPhieu(NGAY, o.daChon ? [{ day_id: "d1", club_id: "c1", rank: 1 }] : [], []), trangThaiDau: "none", choDau: {}, hanDong: null, bayDau: 0 }),
  }));
  const thanh = (h: string) => h.slice(h.indexOf('class="action-bar"'));
  it.each([["vi", viMsg], ["en", en as unknown as typeof viMsg]] as const)("%s: nút khoá và nói rõ lý do, nối với nút cho trình đọc màn hình", (locale, m) => {
    const h = thanh(ve({}, m, locale));
    expect(h).toMatch(/<button[^>]*btn-primary[^>]*aria-disabled="true"|<button[^>]*aria-disabled="true"[^>]*btn-primary/);
    expect(h).toContain('aria-describedby="can-chon"');
    expect(h).toContain(`<p id="can-chon">${m.dangKy.chon.canChon}</p>`);
  });
  it("đã chọn thì nút mở, không còn câu nhắc", () => {
    const h = thanh(ve({ daChon: true }));
    expect(h).not.toContain("aria-disabled");
    expect(h).not.toContain("can-chon");
  });
  it("buổi không có câu lạc bộ nào thì vẫn đi qua được", () => expect(thanh(ve({ clb: [] }))).not.toContain("aria-disabled"));
});

