// CHU1 đợt 2: chữ phóng 130 % ở 360 px, không trang nào được tràn ngang (DESIGN.md mục 3).
//   node scripts/kiem-phong-chu.mjs [http://localhost:3000] [--soi scripts/soi/out] [--phong 150]
// Trang công khai chạy trên bản đã build; trang trong cổng dựng bằng dữ liệu giả của scripts/soi. Mỗi trang đo lúc mới mở và lúc mọi hàng gấp đều mở.
// Phóng chữ mô phỏng bằng cỡ chữ gốc của trang, vì mọi cỡ chữ đều viết bằng rem.
import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const ts = process.argv.slice(2);
const sau = (c) => (ts.includes(c) ? ts[ts.indexOf(c) + 1] : null);
const goc = ts.find((t) => t.startsWith("http"));
const soi = sau("--soi") && resolve(sau("--soi"));
const PHONG = 130, phong = Number(sau("--phong") ?? PHONG);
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
    await p.evaluate((z) => { document.documentElement.style.fontSize = `${z}%`; return document.fonts.ready; }, phong);
    for (const mo of [false, true]) {
      if (mo) await p.evaluate(() => { for (const d of document.querySelectorAll("details")) { d.removeAttribute("name"); d.open = true; } });
      const t = await p.evaluate(doTran);
      if (t) { loi.push(`${ten}${mo ? " (mở hết hàng gấp)" : ""}: ${t}`); break; }
    }
  }
}));
await trinhDuyet.close();
for (const l of loi.sort()) console.log(`TRƯỢT ${l}`);
console.log(`${viec.length} trang ở 360px, chữ ${phong} %: ${loi.length} trang tràn ngang.`);
process.exit(loi.length ? 1 : 0);
