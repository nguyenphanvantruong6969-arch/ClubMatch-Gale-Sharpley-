// BS5: kiểm bằng trình duyệt thật: sau khi cài service worker, tải lại khi mất mạng phải thấy trang offline.
// Chạy: `npx next build && npx next start -p 3123` ở một cửa sổ, rồi `node scripts/kiem_offline.mjs http://localhost:3123`.
// Cần Playwright (đã có sẵn ở máy phát triển; không thêm vào package.json). Không chạy trong CI.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const goc = process.argv[2] ?? "http://localhost:3123";
const b = await chromium.launch();
const ctx = await b.newContext();
const page = await ctx.newPage();
await page.goto(goc + "/vi", { waitUntil: "load" });
await page.evaluate(() => navigator.serviceWorker.ready);
await page.reload({ waitUntil: "load" }); // lần tải này đã nằm dưới sự kiểm soát của SW
const dieuKhien = await page.evaluate(() => !!navigator.serviceWorker.controller);
const caches = await page.evaluate(async () => Object.fromEntries(await Promise.all((await caches.keys()).map(async (k) => [k, (await (await caches.open(k)).keys()).map((r) => new URL(r.url).pathname)]))));
await ctx.setOffline(true);
await page.goto(goc + "/vi/s", { waitUntil: "load" }).catch(() => {});
const tieuDe = await page.title();
const co = await page.locator("text=Bạn đang ngoại tuyến").count();
const coEn = await page.locator("text=You are offline").count();
await ctx.setOffline(false);
const html = (Object.values(caches).flat()).filter((p) => p.endsWith(".html") === false && !p.startsWith("/_next/static") && !/\.(png|svg)$/.test(p));
console.log(JSON.stringify({ dieuKhien, caches: Object.fromEntries(Object.entries(caches).map(([k, v]) => [k, v.length])), tieuDe, co, coEn, luuNhamTrang: html }));
await b.close();
if (!dieuKhien || !co || !coEn || html.length) { console.error("FAIL"); process.exit(1); }
console.log("OK");
