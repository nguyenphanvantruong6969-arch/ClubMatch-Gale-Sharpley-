// BM6: mở từng trang công khai (vi + en) bằng Chromium thật trên `next start`, đợi trang chạy xong JS,
// rồi trượt nếu trình duyệt báo BẤT KỲ vi phạm CSP nào, hoặc trang thiếu header CSP / HSTS.
// Dùng: node scripts/kiem-csp.mjs http://localhost:3000
import { chromium } from "playwright";

const goc = process.argv[2] ?? "http://localhost:3000";
const TRANG = [
  "/", "/how-it-works", "/for-schools", "/for-students", "/security", "/faq", "/research", "/privacy", "/terms", "/contact", "/register-school",
  "/sign-in", "/join", "/demo", "/consent", "/parent", "/notifications", "/a/khong-co", "/s/khong-co", "/t/khong-co",
  "/trang-khong-ton-tai",
];
const DUONG = [...TRANG, ...TRANG.map((p) => `/en${p === "/" ? "" : p}`)];

const trinhDuyet = await chromium.launch();
const loi = [];
try {
  const ctx = await trinhDuyet.newContext();
  for (const p of DUONG) {
    const page = await ctx.newPage();
    const viPham = [];
    page.on("console", (m) => {
      const t = m.text();
      if (/Content Security Policy|Refused to (load|execute|apply|connect|frame)/i.test(t)) viPham.push(t);
    });
    const res = await page.goto(goc + p, { waitUntil: "load" });
    const h = res ? await res.allHeaders() : {};
    if (!h["content-security-policy"]?.includes("'nonce-")) loi.push(`${p}: thiếu CSP có nonce`);
    if (!h["strict-transport-security"]) loi.push(`${p}: thiếu HSTS`);
    // Cho script nạp sau (Turnstile, PostHog) thời gian chạy.
    await page.waitForTimeout(1500);
    for (const v of viPham) loi.push(`${p}: ${v}`);
    console.log(`${viPham.length ? "TRƯỢT" : "ổn   "} ${res?.status()} ${p}`);
    await page.close();
  }
} finally {
  await trinhDuyet.close();
}
if (loi.length) {
  console.error(loi.join("\n"));
  process.exit(1);
}
console.log(`Không có vi phạm CSP trên ${DUONG.length} trang.`);
