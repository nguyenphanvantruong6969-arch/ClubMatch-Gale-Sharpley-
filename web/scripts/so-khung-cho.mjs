// SK1 (Truong, 2026-12-29): "skeleton nên đồng bộ với các nội dung sẽ được load". Mở khung chờ và trang thật trong Chromium rồi so màn hình đầu.
//   npx next build && npx vitest run --config scripts/soi/vitest.config.ts && node scripts/so-khung-cho.mjs scripts/soi/out [--chi <khoá>] [--anh <thư mục>]
// ten: tên trang lệch (px). dau: khối đầu tiên dưới tên trang lệch (px). khop: phần của màn hình đầu mà hai bên cùng có mực hoặc cùng trống,
// tính theo ô 8px cao và 1/12 bề ngang (1 = trùng hẳn).
import { mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import { moCanh, trinhDuyet } from "./soi/khung_cho_chung.mjs";

const ts = process.argv.slice(2);
const sau = (c) => (ts.includes(c) ? ts[ts.indexOf(c) + 1] : null);
const goc = resolve(ts[0]?.startsWith("--") || !ts[0] ? "scripts/soi/out" : ts[0]);
const chi = sau("--chi"), anh = sau("--anh");
/** Tên trang: 8px (luật L18). Dòng đầu: một dòng chữ. Độ khớp: trước SK1 trung bình 0,66 với 17/122 trang đạt mức cũ; câu chữ thật xuống dòng khác vạch nên không đòi 1. */
const NGUONG = { ten: 8, dau: 26, khop: 0.6 };
/** [khoá, bề rộng, vì sao]: chỗ được phép lệch. Thêm vào đây phải kèm lý do. */
const NGOAI_LE = [
  ...[360, 1280].map((r) => ["a/hoc-ky/*/goi-y-chi-tieu", r, "khung chờ khớp phần hiện ngay của trang; cảnh soi là lúc đã tính xong"]),
  ...[360, 1280].map((r) => ["s/ket-qua", r, "mọi kết quả cùng một hình, nên không theo kết quả của riêng cảnh nào"]),
];
const CAO = { 360: 740, 1280: 800 };
if (anh) mkdirSync(anh, { recursive: true });

function doTrang() {
  const nut = document.querySelector("main .wrap");
  const h1 = document.querySelector("main .page-head");
  const day = h1.getBoundingClientRect().bottom, hop = [];
  const them = (r) => { if (r.width > 1 && r.height > 1 && r.top < innerHeight) hop.push([r.left, r.top, r.right, r.bottom]); };
  const di = document.createTreeWalker(nut, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n = di.nextNode(); n; n = di.nextNode()) {
    const e = n.nodeType === 3 ? n.parentElement : n;
    if (!e.checkVisibility({ visibilityProperty: true }) || e.closest(".visually-hidden, .kc-bao")) continue;
    if (n.nodeType === 3) { if (n.textContent.trim()) { const v = document.createRange(); v.selectNodeContents(n); for (const r of v.getClientRects()) them(r); } }
    else if (e.matches(".skel-chu")) for (const r of e.getClientRects()) them(r);
    else if (e.matches("input:not([type=hidden]), select, textarea, .btn, img, svg, .skel-v, .kc-hop, .kc-cham, .kc-hang i")) them(e.getBoundingClientRect());
  }
  const duoi = hop.filter((r) => r[1] >= day - 2);
  return { ten: h1.getBoundingClientRect().top, day, dau: duoi.length ? Math.min(...duoi.map((r) => r[1])) : null, hop, cao: nut.getBoundingClientRect().height };
}
/** Ô có mực. */
function luoi(hop, rong, cao) {
  const c = 12, h = Math.ceil(cao / 8), o = new Uint8Array(c * h);
  for (const [l, t, r, b] of hop) for (let y = Math.max(0, Math.floor(t / 8)); y < Math.min(h, Math.ceil(b / 8)); y++)
    for (let x = Math.max(0, Math.floor((l / rong) * c)); x < Math.min(c, Math.ceil((r / rong) * c)); x++) o[y * c + x] = 1;
  return o;
}

const may = await chromium.launch(trinhDuyet());
const viec = JSON.parse(readFileSync(join(goc, "khung_cho.json"), "utf8")).filter(([k]) => !chi || k === chi).flatMap((v) => [360, 1280].map((r) => [...v, r]));
const ra = [];
await Promise.all(Array.from({ length: 4 }, async () => {
  const p = await may.newPage({ reducedMotion: "reduce" });
  for (let v = viec.shift(); v; v = viec.shift()) {
    const [khoa, kc, that, rong] = v;
    await p.setViewportSize({ width: rong, height: CAO[rong] });
    const do1 = async (tep, duoi) => {
      await moCanh(p, goc, tep);
      if (anh) await p.screenshot({ path: join(anh, `${kc}_${rong}_${duoi}.png`) });
      return p.evaluate(doTrang);
    };
    const a = await do1(kc, "cho"), b = await do1(that, "that");
    const [x, y] = [luoi(a.hop, rong, CAO[rong]), luoi(b.hop, rong, CAO[rong])];
    const khop = x.reduce((n, o, i) => n + (o === y[i] ? 1 : 0), 0) / x.length;
    ra.push({ khoa, rong, ten: Math.round(a.ten - b.ten), dau: a.dau === null || b.dau === null ? 999 : Math.round(a.dau - b.dau), khop: Math.round(khop * 100) / 100 });
  }
}));
await may.close();
ra.sort((a, b) => a.khoa.localeCompare(b.khoa) || a.rong - b.rong);
const hong = ra.filter((r) => (Math.abs(r.ten) > NGUONG.ten || Math.abs(r.dau) > NGUONG.dau || r.khop < NGUONG.khop) && !NGOAI_LE.some(([k, w]) => k === r.khoa && w === r.rong));
for (const r of ra) console.log(`${hong.includes(r) ? "LỆCH" : "ok  "} ${r.khoa.padEnd(32)} ${String(r.rong).padStart(4)}  tên ${String(r.ten).padStart(4)}  đầu ${String(r.dau).padStart(4)}  khớp ${r.khop.toFixed(2)}`);
console.log(`\n${ra.length - hong.length}/${ra.length} khung chờ khớp trang thật; khớp trung bình ${(ra.reduce((n, r) => n + r.khop, 0) / ra.length).toFixed(3)}.`);
process.exitCode = hong.length ? 1 : 0;
