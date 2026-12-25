// TH1: dựng TRANG THẬT của học sinh bằng dữ liệu GIẢ (không đụng Neon) ra tệp HTML để soi giao diện.
//   npx next build && npx vitest run --config scripts/th1/vitest.config.ts && node scripts/th1/chup.mjs <thư mục ra>
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement, Fragment, type ReactNode } from "react";
import { prerender } from "react-dom/static";
import { createTranslator } from "next-intl";
import { expect, it, vi } from "vitest";
import en from "../../messages/en.json";
import viMsg from "../../messages/vi.json";
import { bayGioVN } from "../../src/lib/hoc_sinh/trang_chu";
import { DAI, restGia, type Canh } from "../../tests/fixtures/th1";

const kich = vi.hoisted(() => ({ rest: null as unknown, lang: "vi" }));
vi.mock("next-intl/server", () => ({
  getLocale: async () => kich.lang,
  getMessages: async () => viMsg,
  getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) =>
    createTranslator({ locale, messages: (locale === "en" ? en : viMsg) as never, namespace: namespace as never }),
}));
vi.mock("@/lib/auth/phien", () => ({ layPhien: async () => ({ rest: kich.rest, uid: "u", token: "t" }) }));
vi.mock("@/lib/dong_y/chan", () => ({ chanChuaDongY: async () => {} }));
vi.mock("@/lib/auth/guard", () => ({ requirePortal: async () => {} }));
vi.mock("next/navigation", () => ({ redirect: () => {}, usePathname: () => "/s/thpt-mau", useRouter: () => ({ push() {}, prefetch() {} }) }));
vi.mock("@/components/TinNhanKhach", async () => {
  const { NextIntlClientProvider } = await import("next-intl");
  // eslint-disable-next-line react/no-children-prop -- tệp .ts: kiểu bắt `children` nằm trong props
  return { default: ({ children }: { children: ReactNode }) => createElement(NextIntlClientProvider, { locale: "vi", timeZone: "Asia/Ho_Chi_Minh", messages: viMsg as never, children }) };
});
vi.mock("@/i18n/navigation", () => ({ Link: (p: object) => createElement("a", p), redirect: () => {}, usePathname: () => "/s/thpt-mau", useRouter: () => ({ push() {}, prefetch() {} }), getPathname: () => "/" }));

import Trang from "../../src/app/[locale]/s/[org]/page";
import DaiKetQua from "../../src/components/ket_qua/DaiKetQua";

const congNgay = (n: number) => bayGioVN(new Date(Date.now() + n * 86_400_000)).ngay;
/** Phòng cho mọi ngày trong hai tuần tới: trang chỉ hiện phòng đúng ngày của buổi tới. */
const phong = (club_id: string, ten: string) => Array.from({ length: 15 }, (_, i) => ({ club_id, ngay: congNgay(i), dia_diem: ten }));
const lich = { tu: congNgay(-30), den: congNgay(120) };
const P: Canh = { phase: "PUBLISHED", lich, phong: phong("c1", "Phòng A204") };
const BA = [{ day: "d1", club: "c1" }, { day: "d2", club: "c2" }, { day: "d3", club: "c3" }];

const CANH: Record<string, Canh> = {
  open: { phase: "OPEN" },
  closed: { phase: "CLOSED" },
  mot_buoi: P,
  ba_buoi: { ...P, cho: BA, phong: [...phong("c1", "Phòng A204"), ...phong("c3", "Phòng máy tính tầng 3")], thongBao: 2 },
  thieu_clb_vong2: { ...P, cho: [{ day: "d1", club: "c1" }, { day: "d2", club: null }], vong2: { day: "d2" } },
  loi_moi: { ...P, cho: [{ day: "d1", club: null }, { day: "d2", club: "c2" }], loiMoi: true },
  hai_loi_moi: { ...P, cho: [{ day: "d1", club: null }, { day: "d2", club: null }], loiMoi: [
    { id: "o1", club: "c3", day: "d2", het: `${congNgay(2)}T08:30:00Z` }, { id: "o2", club: "c2", day: "d1", het: `${congNgay(1)}T08:30:00Z` }] },
  doi_cho: { ...P, phase: "MONITORING", doi: [{ day: "d1", club: "c9" }] },
  khong_lich: { phase: "PUBLISHED", lich: null, cho: BA },
  khong_phong: { phase: "APPEAL", lich, cho: BA },
  luu_tru: { phase: "ARCHIVED" },
  ten_dai: { ...P, tenClb: { c1: DAI } },
  loi_ket_qua: { ...P, loi: ["ket_qua_cong_bo"] },
  ky_moi_open: { ...P, kyMoi: true },
};

const RA = resolve(process.env.TH1_OUT ?? "scripts/th1/out");
const CSS_DIR = resolve(".next/static/chunks");

async function chu(noi: ReactNode): Promise<string> {
  const { prelude } = await prerender(noi);
  return new Response(prelude).text();
}

function html(lang: string, than: string): string {
  const css = readdirSync(CSS_DIR).filter((f) => f.endsWith(".css"));
  const lon = css.sort((a, b) => readFileSync(join(CSS_DIR, b)).length - readFileSync(join(CSS_DIR, a)).length);
  const bien = /\.([\w-]*variable)\{--font-bvp/.exec(readFileSync(join(CSS_DIR, lon[0]), "utf8"))?.[1] ?? "";
  const lk = lon.map((f) => `<link rel="stylesheet" href="file://${join(CSS_DIR, f)}">`).join("");
  return `<!doctype html><html lang="${lang}" class="${bien}" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${lk}</head><body><main id="main">${than}</main></body></html>`;
}

it("dựng các cảnh TH1", async () => {
  mkdirSync(RA, { recursive: true });
  let so = 0;
  for (const [ten, k] of Object.entries(CANH)) {
    for (const lang of ten === "ba_buoi" ? ["vi", "en"] : ["vi"]) {
      kich.lang = lang;
      kich.rest = restGia(k);
      const dai = await DaiKetQua({ locale: lang, org: "thpt-mau" });
      const trang = await Trang({ params: Promise.resolve({ org: "thpt-mau" }) });
      const than = await chu(createElement(Fragment, null, dai, trang));
      expect(than).toContain("Trường THPT Mẫu");
      writeFileSync(join(RA, `${ten}_${lang}.html`), html(lang, than));
      so++;
    }
  }
  expect(so).toBe(Object.keys(CANH).length + 1);
});
