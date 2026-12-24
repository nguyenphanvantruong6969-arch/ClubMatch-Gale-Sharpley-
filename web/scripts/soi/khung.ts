/** `ve`: dựng một cảnh ra tệp HTML dùng CSS đã build (chạy `npx next build` trước). Xem diem_danh.render.ts. */
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement, type ReactNode } from "react";
import { prerender } from "react-dom/static";
import { NextIntlClientProvider } from "next-intl";
import en from "../../messages/en.json";
import viMsg from "../../messages/vi.json";
import { kho } from "./gia";

export { datDuong, datRest, loi, type BangGia } from "./gia";

const RA = resolve(process.env.SOI_OUT ?? "scripts/soi/out");
const CSS_DIR = resolve(".next/static/chunks");

let dau: { lop: string; lk: string } | null = null;
function css(): { lop: string; lk: string } {
  if (dau) return dau;
  const ds = readdirSync(CSS_DIR).filter((f) => f.endsWith(".css")).map((f) => join(CSS_DIR, f));
  if (ds.length === 0) throw new Error("[soi] không thấy CSS đã build: chạy `npx next build` trước");
  ds.sort((a, b) => statSync(b).size - statSync(a).size);
  const lop = /\.([\w-]*variable)\{--font-bvp/.exec(readFileSync(ds[0], "utf8"))?.[1] ?? "";
  return (dau = { lop, lk: ds.map((f) => `<link rel="stylesheet" href="file://${f}">`).join("") });
}

/**
 * `canh`: phần tử, hoặc hàm trả phần tử (vd. `() => Trang({ params, searchParams })`; hàm chạy sau khi đã đặt ngôn ngữ).
 * `mo`: tên các hàng gấp (chữ đầu trong <summary>) được mở sẵn, để soi phần bên trong. Trả về HTML của phần thân.
 */
export async function ve(ten: string, canh: ReactNode | (() => ReactNode | Promise<ReactNode>), { lang = "vi", mo = [] }: { lang?: "vi" | "en"; mo?: string[] } = {}): Promise<string> {
  kho().lang = lang;
  const noi = typeof canh === "function" ? await canh() : canh;
  const { prelude } = await prerender(
    // eslint-disable-next-line react/no-children-prop -- tệp .ts
    createElement(NextIntlClientProvider, { locale: lang, timeZone: "Asia/Ho_Chi_Minh", messages: (lang === "en" ? en : viMsg) as never, children: noi }),
  );
  let than = await new Response(prelude).text();
  for (const m of mo) {
    const moi = than.replace(new RegExp(`<details((?:(?!<details)[^>])*)>(<summary[^>]*>(?:<span[^>]*>)?${m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`), "<details open$1>$2");
    if (moi === than) throw new Error(`[soi] ${ten}: không có hàng gấp "${m}"`);
    than = moi;
  }
  const { lop, lk } = css();
  mkdirSync(RA, { recursive: true });
  writeFileSync(join(RA, `${ten}_${lang}.html`),
    `<!doctype html><html lang="${lang}" class="${lop}" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${lk}</head><body><main id="main">${than}</main></body></html>`);
  return than;
}
