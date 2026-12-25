// DR1: dựng TRANG THẬT của học kỳ (quản trị) bằng dữ liệu GIẢ ra HTML để soi mục "Nhóm dự trữ".
//   npx next build && npx vitest run --config scripts/dr1/vitest.config.ts && node scripts/th1/chup.mjs scripts/dr1/out
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement, type ReactNode } from "react";
import { prerender } from "react-dom/static";
import { createTranslator } from "next-intl";
import { expect, it, vi } from "vitest";
import en from "../../messages/en.json";
import viMsg from "../../messages/vi.json";

const kich = vi.hoisted(() => ({ rest: null as unknown, lang: "vi" }));
vi.mock("next-intl/server", () => ({
  setRequestLocale: () => {},
  getMessages: async () => viMsg,
  getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) =>
    createTranslator({ locale, messages: (locale === "en" ? en : viMsg) as never, namespace: namespace as never }),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/phien", () => ({ layPhien: async () => ({ rest: kich.rest, uid: "u", token: "t" }) }));
vi.mock("@/lib/dong_y/chan", () => ({ chanChuaDongY: async () => {} }));
vi.mock("@/lib/auth/guard", () => ({ requirePortal: async () => {} }));
vi.mock("next/navigation", () => ({ redirect: () => {}, usePathname: () => "/a/thpt-mau", useRouter: () => ({ push() {}, prefetch() {} }) }));
vi.mock("@/i18n/navigation", () => ({ Link: (p: object) => createElement("a", p), redirect: () => {}, usePathname: () => "/a/thpt-mau", useRouter: () => ({ push() {}, prefetch() {} }), getPathname: () => "/" }));
vi.mock("next-intl", async (goc) => {
  const m = await goc<typeof import("next-intl")>();
  return { ...m, useTranslations: (ns: string) => m.createTranslator({ locale: kich.lang, messages: (kich.lang === "en" ? en : viMsg) as never, namespace: ns as never }), useLocale: () => kich.lang };
});

import Trang from "../../src/app/[locale]/a/[org]/hoc-ky/[term]/page";

const ORG = "00000000-0000-0000-0000-00000000f001";
const TERM = "00000000-0000-0000-0000-0000000000aa";
const clb = (id: string, name: string, type: string, capacity: number | null) =>
  ({ id, term_id: TERM, day_id: "d1", name, description: "", type, capacity, room_capacity: type === "FREE" ? 40 : null, min_members: null, max_groups: null, approved: true, setup_answers: {} });

function rest(phase: string, coNhom: boolean) {
  const bang: Record<string, unknown[]> = {
    organization: [{ id: ORG, slug: "thpt-mau", name: "Trường THPT Mẫu", status: "active" }],
    term: [{ id: TERM, org_id: ORG, name: "Học kỳ 1", phase, opens_at: null, closes_at: null, engine_config: {}, copied_from: null, allocation_done_at: null }],
    session_day: [{ id: "d1", term_id: TERM, label: "Chiều thứ Hai", weekday: 1 }],
    club: [clb("c1", "Câu lạc bộ Robot", "LIMITED", 2), clb("c2", "Câu lạc bộ Nghiên cứu khoa học và Tranh biện liên trường", "SELECTIVE", 20), clb("c3", "Cờ vua", "FREE", null)],
    reserve_group: coNhom ? [
      { id: "g1", term_id: TERM, name: "Ban điều hành Robot", club_id: "c1" },
      { id: "g2", term_id: TERM, name: "Thành viên cũ của câu lạc bộ nghiên cứu khoa học", club_id: "c2" },
      { id: "g3", term_id: TERM, name: "Đội tuyển", club_id: null },
    ] : [],
    reserve_member: coNhom ? [...Array(8)].map((_, i) => ({ group_id: i < 3 ? "g1" : "g2", membership_id: `m${i}` })) : [],
    membership: [...Array(8)].map((_, i) => ({ id: `m${i}`, student_code: `HS00${i + 1}`, status: "active", user_id: `u${i}` })),
  };
  return {
    select: async (t: string) => ({ ok: true, errors: [], data: bang[t] ?? [] }),
    rpc: async () => ({ ok: true, errors: [], data: {} }),
  };
}

const CANH: Record<string, [string, boolean, string]> = {
  soan: ["SETUP", true, "vi"], soan_en: ["SETUP", true, "en"], trong: ["SETUP", false, "vi"], khoa: ["ALLOCATED", true, "vi"],
};
const RA = resolve("scripts/dr1/out");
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

it("dựng các cảnh DR1", async () => {
  mkdirSync(RA, { recursive: true });
  for (const [ten, [phase, coNhom, lang]] of Object.entries(CANH)) {
    kich.rest = rest(phase, coNhom);
    kich.lang = lang;
    const than = await chu(await Trang({ params: Promise.resolve({ locale: lang, org: "thpt-mau", term: TERM }), searchParams: Promise.resolve({}) }));
    expect(than).toContain('id="nhom"');
    writeFileSync(join(RA, `${ten}.html`), html(lang, than));
  }
});
