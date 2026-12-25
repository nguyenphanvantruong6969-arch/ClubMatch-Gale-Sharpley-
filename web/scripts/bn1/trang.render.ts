// BN1: dựng TRANG THẬT (điểm danh, trang chủ học sinh, trang giáo viên) bằng dữ liệu GIẢ (không đụng Neon) ra tệp HTML.
//   npx next build && npx vitest run --config scripts/bn1/vitest.config.ts && node scripts/gv1/chup.mjs scripts/bn1/out
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement, type ReactNode } from "react";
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

import TrangHs from "../../src/app/[locale]/s/[org]/page";
import TrangDd from "../../src/app/[locale]/t/[org]/diem-danh/[club]/page";
import TrangGv from "../../src/app/[locale]/t/[org]/page";

const congNgay = (n: number) => bayGioVN(new Date(Date.now() + n * 86_400_000)).ngay;
const thuCua = (iso: string) => ((new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
const HOM_NAY = congNgay(0);
const LICH = { tu: congNgay(-30), den: congNgay(120) };
/** Buổi theo lịch giả vào thứ Sáu (BUOI d1 của fixture): hai thứ Sáu tới. */
const SAU = Array.from({ length: 14 }, (_, i) => congNgay(i + 1)).filter((x) => thuCua(x) === 5);
const [S1, S2] = SAU;
const CLB = "00000000-0000-4000-8000-000000000001";

type Dd = { ten?: string; so?: number; nghi?: { ngay: string; ly_do: string }[]; diemDanhHomNay?: boolean; keHoach?: string };
function restDd(k: Dd) {
  const hs = Array.from({ length: k.so ?? 4 }, (_, i) => ({ membership_id: `m${i}`, ten: ["Nguyễn An", "Trần Bình", "Lê Chi", "Phạm Dũng"][i % 4] + (i > 3 ? ` ${i}` : ""), ma: `HS${100 + i}`, lop: "10A1", vang_gan_day: i === 1 ? 2 : 0 }));
  const ok = (data: unknown) => Promise.resolve({ ok: true, data, errors: [] });
  const ten = k.ten ?? "Guitar";
  const rpc: Record<string, unknown> = {
    diem_danh_clb: {
      term: { id: "t1", name: "Học kỳ 1 năm 2026-2027", phase: "MONITORING" }, clb: { id: CLB, name: ten, day_id: "d1", buoi: "Thứ Sáu" }, hom_nay: HOM_NAY, hoc_sinh: hs,
      buoi_gan_day: [...(k.diemDanhHomNay ? [HOM_NAY] : []), congNgay(-6)].map((ngay) => ({ id: ngay, ngay, diem: Object.fromEntries(hs.map((h, i) => [h.membership_id, i === 1 ? "vang" : "co_mat"])) })),
    },
    nhat_ky_buoi: {
      hom_nay: HOM_NAY, buoi: [...(k.keHoach ? [{ ngay: k.keHoach, noi_dung: "Buổi thêm", dia_diem: "Phòng nhạc", so_phut: 60 }] : []), { ngay: S2, noi_dung: "Tập bài mới", dia_diem: "Phòng A204", so_phut: 90 }], nghi: k.nghi ?? [],
      so_nhan: hs.length, lich: { ...LICH, thu: 5, ket_thuc: "17:00" },
    },
    ban_can_su: { ban: [], buoi_ho: [] },
    ho_so_tham_gia_clb: { term: { id: "t1", name: "", phase: "MONITORING" }, clb: { id: CLB, name: ten }, hoc_sinh: [] },
  };
  return { select: (t: string) => ok(t === "organization" ? [{ id: "o", name: "Trường THPT Mẫu (dữ liệu giả)", slug: "thpt-mau", status: "active" }] : []), rpc: (t: string) => ok(rpc[t] ?? null) };
}

function restGv(nghi: { ngay: string; ly_do: string }[]) {
  const ok = (data: unknown) => Promise.resolve({ ok: true, data, errors: [] });
  const c = [{ id: "c1", name: "Guitar" }, { id: "c2", name: DAI }].map((x) => ({ ...x, term_id: "t1", day_id: "d1", description: "", type: "LIMITED", capacity: 30, room_capacity: null, min_members: 12, max_groups: null, approved: true, setup_answers: {} }));
  const bang: Record<string, unknown[]> = {
    organization: [{ id: "o", name: "Trường THPT Mẫu (dữ liệu giả)", slug: "thpt-mau", status: "active" }],
    club_staff: c.map((x) => ({ club_id: x.id })), club: c, club_gioi_thieu: [], homeroom_class: [], session_day: [{ id: "d1", label: "Thứ Sáu" }],
    term: [{ id: "t1", phase: "MONITORING", name: "Học kỳ 1 năm 2026-2027", org_id: "o", opens_at: null, closes_at: null, copied_from: null }],
  };
  const rpc: Record<string, unknown> = {
    clb_diem_danh: { term: { id: "t1", name: "", phase: "MONITORING" }, clb: c.map((x) => ({ id: x.id, name: x.name, day_id: "d1", so_em: 28, so_buoi: 6, can_xem: 0 })) },
    lich_cua_toi: { term: { id: "t1", name: "" }, org: { name: "", slug: "" }, ...LICH, muc: c.map((x, i) => ({ day_id: "d1", label: "Thứ Sáu", thu: 5, bat_dau: "15:30", ket_thuc: "17:00", club_id: x.id, club_name: x.name, vai: "giao_vien", nghi: i === 0 ? nghi : [] })) },
  };
  return { select: (t: string) => ok(bang[t] ?? []), rpc: (t: string) => ok(rpc[t] ?? null) };
}

const NGHI = [{ ngay: S1, ly_do: "Nhà trường tổ chức thi giữa học kỳ" }];
const DD: Record<string, [Dd, string]> = {
  dd_hom_nay: [{}, HOM_NAY], dd_sai_thu: [{}, congNgay(2 + (thuCua(congNgay(2)) === 5 ? 1 : 0))], dd_sai_thu_co_ke_hoach: [{ keHoach: congNgay(3) }, congNgay(3)], dd_ngay_toi: [{}, S2], dd_da_nghi: [{ nghi: NGHI }, S1], dd_da_diem_danh: [{ diemDanhHomNay: true }, HOM_NAY],
  dd_mot_em_ten_dai: [{ so: 1, ten: DAI }, S1], dd_30_em: [{ so: 30 }, S1],
};
const HS_P: Canh = { phase: "MONITORING", lich: LICH };
const HS: Record<string, Canh> = {
  hs_nghi_co_ly_do: { ...HS_P, nghi: { c1: NGHI } }, hs_nghi_khong_ly_do: { ...HS_P, nghi: { c1: [{ ngay: S1, ly_do: "" }] } },
  hs_nghi_het: { ...HS_P, lich: { tu: LICH.tu, den: S2 }, nghi: { c1: [{ ngay: S1, ly_do: "" }, { ngay: S2, ly_do: "" }] } },
};

const RA = resolve(process.env.BN1_OUT ?? "scripts/bn1/out");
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

it("dựng các cảnh BN1", async () => {
  mkdirSync(RA, { recursive: true });
  const ghi = (ten: string, lang: string, than: string) => {
    expect(than).toContain("Học kỳ 1");
    writeFileSync(join(RA, `${ten}_${lang}.html`), html(lang, than));
    // Bản mở sẵn từng khối gấp của BN1 để soi phần bên trong.
    if (!ten.startsWith("dd_")) return;
    for (const [duoi, ten2] of [["nghi", "Báo nghỉ"], ["phong", "Đổi phòng"], ["ke_hoach", "Kế hoạch"], ["lich_su", "Điểm danh gần đây"]]) {
      const mo = than.replace(new RegExp(`<details (class="hang-gap" name="[a-z-]+"><summary><span>${ten2}</span>)`), "<details open $1");
      if (mo !== than) writeFileSync(join(RA, `${ten}_mo_${duoi}_${lang}.html`), html(lang, mo));
    }
  };
  for (const [ten, [k, ngay]] of Object.entries(DD)) {
    for (const lang of ten === "dd_ngay_toi" || ten === "dd_da_nghi" ? ["vi", "en"] : ["vi"]) {
      kich.lang = lang;
      kich.rest = restDd(k);
      ghi(ten, lang, await chu(await TrangDd({ params: Promise.resolve({ org: "thpt-mau", club: CLB }), searchParams: Promise.resolve({ ngay }) })));
    }
  }
  for (const [ten, k] of Object.entries(HS)) {
    kich.rest = restGia(k);
    kich.lang = "vi";
    ghi(ten, "vi", await chu(await TrangHs({ params: Promise.resolve({ org: "thpt-mau" }) })));
  }
  kich.rest = restGv(NGHI);
  kich.lang = "vi";
  ghi("gv", "vi", await chu(await TrangGv({ params: Promise.resolve({ org: "thpt-mau" }), searchParams: Promise.resolve({}) })));
});
