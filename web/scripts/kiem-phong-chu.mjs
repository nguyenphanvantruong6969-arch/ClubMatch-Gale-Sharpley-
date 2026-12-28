// CHU1 đợt 2 và 3: chữ 100, 130, 150 và 200 % ở 360 px, không trang nào được tràn ngang, ngắt giữa từ ngắn hay để chữ trào khỏi nút, khỏi hình (DESIGN.md mục 3).
//   node scripts/kiem-phong-chu.mjs [http://localhost:3000] [--soi scripts/soi/out] [--phong 150,175]
// Trang công khai chạy trên bản đã build; trang trong cổng dựng bằng dữ liệu giả của scripts/soi. Mỗi trang đo lúc mới mở và lúc mọi hàng gấp đều mở.
// Phóng chữ mô phỏng bằng cỡ chữ gốc của trang, vì mọi cỡ chữ đều viết bằng rem.
import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const ts = process.argv.slice(2);
const sau = (c) => (ts.includes(c) ? ts[ts.indexOf(c) + 1] : null);
const goc = ts.find((t) => t.startsWith("http"));
const soi = sau("--soi") && resolve(sau("--soi"));
const PHONG = [100, 130, 150, 200], phong = sau("--phong")?.split(",").map(Number) ?? PHONG;
const CONG_KHAI = ["/", "/cach-hoat-dong", "/demo", "/nghien-cuu", "/hoi-dap", "/cho-truong", "/cho-hoc-sinh", "/du-lieu-va-bao-mat", "/quyen-rieng-tu", "/dieu-khoan", "/lien-he", "/dang-nhap", "/vao", "/dang-ky-truong",
  "/en", "/en/how-it-works", "/en/demo", "/en/research", "/en/faq", "/en/for-schools", "/en/for-students", "/en/security", "/en/privacy", "/en/terms", "/en/contact", "/en/sign-in", "/en/vao", "/en/register-school"];

const viec = [...(goc ? CONG_KHAI.map((u) => [u, goc + u]) : []), ...(soi ? readdirSync(soi).filter((t) => t.endsWith(".html")).map((t) => [t, `file://${join(soi, t)}`]) : [])];
if (!viec.length) throw new Error("cần địa chỉ trang hoặc --soi");

/** Số px tràn ngang và các phần tử ngoài cùng gây tràn (bỏ phần nằm trong vùng tự cuộn). */
const doTran = () => {
  const w = document.documentElement.clientWidth, du = document.documentElement.scrollWidth - w;
  if (du <= 0) return null;
  const ngoai = [...document.querySelectorAll("body *")].filter((e) => {
    const r = e.getBoundingClientRect();
    if (!r.width || r.right <= w + 0.5) return false;
    for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(x).overflowX)) return false;
    return true;
  });
  const la = ngoai.filter((e) => !ngoai.some((x) => x !== e && e.contains(x))).slice(0, 3);
  return `${du}px: ${la.map((e) => `${e.localName}.${String(e.className)} trong ${e.parentElement.localName}.${String(e.parentElement.className)} "${e.textContent.trim().slice(0, 40)}"`).join(" | ")}`;
};

/** Từ ngắn (tới 14 chữ cái) bị ngắt giữa chừng thành hai hàng: không tràn nhưng không đọc được. Địa chỉ thư và mã dài được phép ngắt. */
const doNgat = () => {
  const ra = [], r = document.createRange(), di = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = di.nextNode(); n; n = di.nextNode()) {
    if (!/\p{L}{2}/u.test(n.data) || !n.parentElement.checkVisibility({ visibilityProperty: true }) || n.parentElement.closest("script, style, option, .visually-hidden, .ma-dai, code")) continue;
    // Cả cụm liền là địa chỉ thư, địa chỉ web hay mã thì bỏ qua.
    const cum = [...n.data.matchAll(/\S+/g)].filter((c) => !/[@_/]|\.[\p{L}\d]/u.test(c[0]));
    for (const m of cum.flatMap((c) => [...c[0].matchAll(/[\p{L}\d]+/gu)].map((x) => ({ 0: x[0], index: c.index + x.index })))) {
      if (!/^\p{L}{2,14}$/u.test(m[0])) continue;
      r.setStart(n, m.index); r.setEnd(n, m.index + 1); const dau = r.getBoundingClientRect();
      r.setStart(n, m.index + m[0].length - 1); r.setEnd(n, m.index + m[0].length); const cuoi = r.getBoundingClientRect();
      if (dau.width && cuoi.top > dau.top + dau.height / 2) ra.push(`"${m[0]}" trong ${n.parentElement.closest(":not(chu-n, chu-t, chu-b)").outerHTML.slice(0, 60)}`);
    }
  }
  return ra.length ? `ngắt giữa từ ${ra.length} chỗ: ${[...new Set(ra)].slice(0, 4).join(" | ")}` : null;
};

/** Chữ trào khỏi nút, hoặc chữ trong hình bị mép hình cắt. */
const doTrao = () => {
  const ra = [], thay = (e) => e.checkVisibility({ visibilityProperty: true });
  for (const e of document.querySelectorAll(".btn, .chip")) if (thay(e) && e.scrollWidth > e.clientWidth + 1) ra.push(`chữ trào khỏi ${e.localName}.${e.className} "${e.textContent.trim().slice(0, 30)}"`);
  for (const e of document.querySelectorAll("svg text")) {
    if (!thay(e)) continue;
    const c = e.getBoundingClientRect(), h = e.ownerSVGElement.getBoundingClientRect();
    if (c.width && (c.left < h.left - 1 || c.right > h.right + 1)) ra.push(`hình cắt chữ "${e.textContent.trim().slice(0, 30)}"`);
  }
  return ra.length ? `${ra.length} chỗ: ${[...new Set(ra)].slice(0, 4).join(" | ")}` : null;
};

const may = process.env.CHROMIUM ?? (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
const trinhDuyet = await chromium.launch(may ? { executablePath: may, args: ["--no-sandbox"] } : {});
const loi = [];
let i = 0;
await Promise.all([0, 1, 2, 3].map(async () => {
  const p = await trinhDuyet.newPage({ viewport: { width: 360, height: 800 } });
  while (i < viec.length) {
    const [ten, url] = viec[i++];
    const tra = await p.goto(url, { waitUntil: "load" });
    if (url.startsWith("http") && tra.status() !== 200) { loi.push(`${ten}: trả ${tra.status()}`); continue; }
    // Phần tải sau: đợi nội dung thật thay khung chờ, nếu không sẽ đo nhầm khung chờ và bỏ sót chỗ tràn.
    await p.waitForFunction(() => !document.querySelector('template[id^="B:"]'), null, { timeout: 10000 });
    await p.evaluate(() => document.fonts.ready);
    for (const mo of [false, true]) {
      if (mo) await p.evaluate(() => { for (const d of document.querySelectorAll("details")) { d.removeAttribute("name"); d.open = true; } });
      for (const z of phong) {
        await p.evaluate((z) => { document.documentElement.style.fontSize = `${z}%`; }, z);
        for (const t of [await p.evaluate(doTran), await p.evaluate(doNgat), await p.evaluate(doTrao)]) if (t) loi.push(`${z} % ${ten}${mo ? " (mở hết hàng gấp)" : ""}: ${t}`);
      }
    }
  }
}));
await trinhDuyet.close();
for (const l of loi.sort()) console.log(`TRƯỢT ${l}`);
console.log(`${viec.length} trang ở 360px, chữ ${phong.join(", ")} %: ${loi.length} lượt tràn ngang, ngắt giữa từ hoặc chữ trào khỏi khung.`);
process.exit(loi.length ? 1 : 0);
