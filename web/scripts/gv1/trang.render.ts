// GV1: dựng TRANG THẬT của giáo viên bằng dữ liệu GIẢ (không đụng Neon) ra tệp HTML để soi giao diện.
//   npx next build && npx vitest run --config scripts/gv1/vitest.config.ts && node scripts/gv1/chup.mjs <thư mục ra>
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { ReactNode } from "react";
import { prerender } from "react-dom/static";
import { createTranslator } from "next-intl";
import { expect, it, vi } from "vitest";
import en from "../../messages/en.json";
import viMsg from "../../messages/vi.json";

const kich = vi.hoisted(() => ({ rest: null as unknown, lang: "vi" }));
vi.mock("next-intl/server", () => ({
  getLocale: async () => kich.lang,
  getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) =>
    createTranslator({ locale, messages: (locale === "en" ? en : viMsg) as never, namespace: namespace as never }),
}));
vi.mock("@/lib/auth/phien", () => ({ layPhien: async () => ({ rest: kich.rest, uid: "u", token: "t" }) }));
vi.mock("@/lib/dong_y/chan", () => ({ chanChuaDongY: async () => {} }));
vi.mock("@/lib/auth/guard", () => ({ requirePortal: async () => {} }));
vi.mock("next/navigation", () => ({ redirect: () => {}, usePathname: () => "/t/thpt-mau", useRouter: () => ({ push() {}, prefetch() {} }) }));

import Trang from "../../src/app/[locale]/t/[org]/page";
import TrangDiemDanh from "../../src/app/[locale]/t/[org]/diem-danh/page";

type Clb = Record<string, unknown> & { id: string; term_id: string };
type Kich = { terms: [string, string, string][]; clbs: Clb[]; chuNhiem?: boolean; loiSo?: boolean };
const clb = (id: string, term: string, ten: string, them: Record<string, unknown> = {}): Clb => ({
  id, term_id: term, day_id: id.charCodeAt(id.length - 1) % 2 ? "d1" : "d2", name: ten, description: "", type: "LIMITED", capacity: 30, room_capacity: null, min_members: 12, max_groups: null, approved: true,
  setup_answers: { lich_sinh_hoat: "Thứ Sáu 15:30, phòng A204", ly_do_gioi_han: "Phòng chỉ chứa 30 người" }, ...them,
});
const chon = { type: "SELECTIVE", setup_answers: { lich_sinh_hoat: "Thứ Hai 15:30, phòng nhạc", ly_do_gioi_han: "Thiếu nhạc cụ", loai_thu_thach: "VIDEO", diem_san: 6 } };
const DAI = "Câu lạc bộ Nghiên cứu khoa học liên môn và Sáng tạo kỹ thuật dành cho học sinh khối 10, 11 và 12";

const CANH: Record<string, Kich> = {
  precheck: { terms: [["t1", "PRECHECK", "Học kỳ 2 năm 2026-2027"]], clbs: [clb("c1", "t1", "Guitar", chon), clb("c2", "t1", "Bóng rổ")] },
  open: { terms: [["t1", "OPEN", "Học kỳ 2 năm 2026-2027"]], clbs: [clb("c1", "t1", "Guitar", chon), clb("c2", "t1", DAI)] },
  nhu_cau: { terms: [["t1", "DEMAND_REVIEW", "Học kỳ 2 năm 2026-2027"]], clbs: [clb("c1", "t1", "Guitar", chon), clb("c2", "t1", "Bóng rổ")] },
  theo_doi_1: { terms: [["t1", "MONITORING", "Học kỳ 1 năm 2026-2027"]], clbs: [clb("c1", "t1", "Guitar", chon)], chuNhiem: true },
  theo_doi_4: {
    terms: [["t1", "MONITORING", "Học kỳ 1 năm 2026-2027"], ["t0", "ARCHIVED", "Học kỳ 2 năm 2025-2026"]],
    clbs: [clb("c1", "t1", "Guitar", chon), clb("c2", "t1", DAI), clb("c3", "t1", "Bóng rổ"), clb("c4", "t1", "Tiếng Anh giao tiếp"), clb("c5", "t0", "Cờ vua")],
    chuNhiem: true,
  },
  loi_so_lieu: { terms: [["t1", "PUBLISHED", "Học kỳ 1 năm 2026-2027"]], clbs: [clb("c1", "t1", "Guitar"), clb("c2", "t1", DAI)], loiSo: true },
  chu_nhiem: { terms: [["t1", "OPEN", "Học kỳ 1"]], clbs: [], chuNhiem: true },
  khong_clb: { terms: [["t1", "OPEN", "Học kỳ 1"]], clbs: [] },
};

function restGia(k: Kich) {
  const bang: Record<string, unknown[]> = {
    organization: [{ id: "o", name: "Trường THPT Mẫu (dữ liệu giả)", slug: "thpt-mau", status: "active" }],
    club_staff: k.clbs.map((c) => ({ club_id: c.id })),
    homeroom_class: k.chuNhiem ? [{ class_name: "10A1" }] : [],
    term: k.terms.map(([id, phase, name]) => ({ id, phase, name, org_id: "o", opens_at: null, closes_at: null, copied_from: null })),
    club: k.clbs,
    club_gioi_thieu: k.clbs.slice(0, 1).map((c) => ({ club_id: c.id, buoi_thuong_lam: "Tập theo nhóm", can_chuan_bi: "Đàn", nguoi_phu_trach: "Cô Lan" })),
    session_day: [{ id: "d1", label: "Thứ Sáu" }, { id: "d2", label: "Thứ Hai" }],
  };
  const ok = (data: unknown) => Promise.resolve({ ok: true, data, errors: [] });
  return {
    select: (t: string) => ok(bang[t] ?? []),
    rpc: (ten: string, a: { p_term: string }) => {
      const cua = k.clbs.filter((c) => c.term_id === a.p_term);
      if (ten === "nhu_cau_clb") return ok(cua.map((c, i) => ({ club_id: c.id, nv1: 42 - i * 20, chon: 51 - i * 20 })));
      if (k.loiSo) return Promise.resolve({ ok: false, data: null, errors: [{ code: "loi_chung", params: {} }] });
      const term = k.terms.find((t) => t[0] === a.p_term)!;
      return ok({ term: { id: term[0], name: term[2], phase: term[1] }, clb: cua.map((c, i) => ({ id: c.id, name: c.name, day_id: c.day_id, so_em: 28 - i * 3, so_buoi: 6, can_xem: i % 2 ? 0 : 2 })) });
    },
  };
}

const RA = resolve(process.env.GV1_OUT ?? "scripts/gv1/out");
const CSS_DIR = resolve(".next/static/chunks");

async function html(lang: string, noi: ReactNode): Promise<string> {
  const { prelude } = await prerender(noi);
  const than = await new Response(prelude).text();
  const css = readdirSync(CSS_DIR).filter((f) => f.endsWith(".css"));
  const lon = css.sort((a, b) => readFileSync(join(CSS_DIR, b)).length - readFileSync(join(CSS_DIR, a)).length);
  const bien = /\.([\w-]*variable)\{--font-bvp/.exec(readFileSync(join(CSS_DIR, lon[0]), "utf8"))?.[1] ?? "";
  const lk = lon.map((f) => `<link rel="stylesheet" href="file://${join(CSS_DIR, f)}">`).join("");
  return `<!doctype html><html lang="${lang}" class="${bien}" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${lk}</head><body><main id="main">${than}</main></body></html>`;
}

it("dựng các cảnh GV1", async () => {
  mkdirSync(RA, { recursive: true });
  for (const [ten, k] of Object.entries(CANH)) {
    for (const lang of ten === "theo_doi_4" ? ["vi", "en"] : ["vi"]) {
      kich.lang = lang;
      kich.rest = restGia(k);
      const noi = await Trang({ params: Promise.resolve({ org: "thpt-mau" }), searchParams: Promise.resolve({}) });
      const ra = await html(lang, noi);
      expect(ra).toContain("Trường THPT Mẫu");
      writeFileSync(join(RA, `${ten}_${lang}.html`), ra);
    }
  }
  kich.rest = restGia(CANH.theo_doi_4);
  kich.lang = "vi";
  const dd = await TrangDiemDanh({ params: Promise.resolve({ org: "thpt-mau" }) });
  writeFileSync(join(RA, "diem_danh_vi.html"), await html("vi", dd));
  expect(readdirSync(RA).filter((f) => f.endsWith(".html")).length).toBe(Object.keys(CANH).length + 2);
});
