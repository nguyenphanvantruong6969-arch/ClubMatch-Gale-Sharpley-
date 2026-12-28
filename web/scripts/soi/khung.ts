/** `ve`: dựng một cảnh ra tệp HTML dùng CSS đã build (chạy `npx next build` trước). Xem diem_danh.render.ts. */
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement, type ReactNode } from "react";
import { prerender } from "react-dom/static";
import { NextIntlClientProvider } from "next-intl";
import { boTinNhan, kho } from "./gia";

export { datDuong, datRest, loi, type BangGia } from "./gia";

const RA = resolve(process.env.SOI_OUT ?? "scripts/soi/out");
const CSS_DIR = resolve(".next/static/chunks");

let dau: { lop: string; lk: string } | null = null;
function css(): { lop: string; lk: string } {
  if (dau) return dau;
  const ds = readdirSync(CSS_DIR).filter((f) => f.endsWith(".css")).map((f) => join(CSS_DIR, f));
  if (ds.length === 0) throw new Error("[soi] không thấy CSS đã build: chạy `npx next build` trước");
  ds.sort((a, b) => statSync(b).size - statSync(a).size);
  // CHU1: lớp phông có thể nằm ở bất kỳ tệp CSS nào; thiếu nó thì trang soi hiện bằng phông dự phòng và mọi số đo chữ đều sai.
  const lop = ds.map((f) => /\.([\w-]*variable)\{--font-bvp/.exec(readFileSync(f, "utf8"))?.[1]).find(Boolean);
  if (!lop) throw new Error("[soi] không thấy lớp phông --font-bvp trong CSS đã build");
  return (dau = { lop, lk: ds.map((f) => `<link rel="stylesheet" href="file://${f}">`).join("") });
}

/** Tên hàng gấp có thể nằm trong ô giữ chỗ hai ngôn ngữ (NN2: <chu-n><chu-t>). */
const hangGap = (m: string) => new RegExp(`<details((?:(?!<details)[^>])*)>(<summary[^>]*>(?:<(?:span|chu-n|chu-t)[^>]*>)*${m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`);

/**
 * `canh`: phần tử, hoặc hàm trả phần tử (vd. `() => Trang({ params, searchParams })`; hàm chạy sau khi đã đặt ngôn ngữ).
 * `mo`: tên các hàng gấp (chữ đầu trong <summary>) được mở sẵn, để soi phần bên trong. Trả về HTML của phần thân.
 */
export async function ve(ten: string, canh: ReactNode | (() => ReactNode | Promise<ReactNode>), { lang = "vi", mo = [] }: { lang?: "vi" | "en"; mo?: string[] } = {}): Promise<string> {
  const vi = await dung(ten, canh, lang, mo);
  // NN2: cùng cảnh bằng tiếng Anh, để scripts/kiem-dung-yen.mjs so vị trí mọi phần tử. Cảnh là phần tử dựng sẵn thì chữ truyền vào đã cố định, bỏ qua.
  if (lang === "vi" && typeof canh === "function") {
    const thuTu = [...vi.matchAll(/<details[^>]*>/g)].flatMap((m, i) => (/ open/.test(m[0]) ? [i] : []));
    try { await dung(ten, canh, "en", thuTu); } finally { kho().lang = "vi"; }
  }
  return vi;
}

async function dung(ten: string, canh: ReactNode | (() => ReactNode | Promise<ReactNode>), lang: "vi" | "en", mo: (string | number)[]): Promise<string> {
  kho().lang = lang;
  const noi = typeof canh === "function" ? await canh() : canh;
  const { prelude } = await prerender(
    // eslint-disable-next-line react/no-children-prop -- tệp .ts
    createElement(NextIntlClientProvider, { locale: lang, timeZone: "Asia/Ho_Chi_Minh", messages: boTinNhan(lang) as never, children: noi }),
  );
  let than = await new Response(prelude).text();
  for (const m of mo) {
    if (typeof m === "number") { let i = 0; than = than.replace(/<details([^>]*)>/g, (g, x: string) => (i++ === m && !/ open/.test(x) ? `<details open${x}>` : g)); continue; }
    const moi = than.replace(hangGap(m), "<details open$1>$2");
    if (moi === than) throw new Error(`[soi] ${ten}: không có hàng gấp "${m}"`);
    than = moi;
  }
  // `href="[object Object]"` là liên kết giả của thiet_lap.ts, không phải lỗi.
  const vat = than.search(/(?<!href=")\[object Object\]/);
  if (vat >= 0) throw new Error(`[soi] ${ten}: có phần tử bị ghép vào chuỗi: ${than.slice(Math.max(0, vat - 120), vat + 40)}`);
  const { lop, lk } = css();
  mkdirSync(RA, { recursive: true });
  writeFileSync(join(RA, `${ten}_${lang}.html`),
    `<!doctype html><html lang="${lang}" class="${lop}" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${lk}</head><body><main id="main">${than}</main></body></html>`);
  return than;
}
