// NN2 (Truong, 2026-12-25): «các element hay object nên được đồng bộ vị trí cho dù bất cứ ngôn ngữ nào đi nữa».
// Mở cùng một trang bằng VI rồi bằng EN trong Chromium thật và so khung của MỌI phần tử: vị trí và kích thước phải trùng nhau.
//   node scripts/kiem-dung-yen.mjs http://localhost:3000 --soi scripts/soi/out [--chi <chuỗi trong tên trang>]
// Trang công khai chạy trên bản đã build; trang trong cổng (học sinh, giáo viên, quản trị, phụ huynh) dựng bằng dữ liệu giả của scripts/soi.
// Mỗi trang ở 360, 768 và 1280 px, lúc mới mở và lúc mọi hàng gấp đều mở; trang công khai thêm 320 px (bằng điện thoại phóng chữ).
// NN3: trang tiếng Việt bật `data-xem="en"` (điều xảy ra ngay khi bấm EN) phải hiện đúng từng chữ như trang tiếng Anh thật, và ngược lại. Thiếu chỗ nào thì chỗ đó
// còn chữ cũ cho tới khi máy chủ trả lời.
// Không tính: chữ chạy giữa câu (liên kết, chữ đậm trong một đoạn văn), vì trật tự từ của hai ngôn ngữ khác nhau.
import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const ts = process.argv.slice(2);
const goc = ts.find((x) => x.startsWith("http")) ?? "http://localhost:3000";
const sau = (c) => (ts.includes(c) ? ts[ts.indexOf(c) + 1] : null);
const soi = sau("--soi") && resolve(sau("--soi")), chi = sau("--chi") ?? "";
const RONG = [360, 768, 1280];
const LECH = 1; // px, sai số làm tròn
/** [tên, địa chỉ VI, địa chỉ EN]: lấy từ src/i18n/routes.ts. */
const CONG = [["home", "/", "/en"], ["how", "/cach-hoat-dong", "/en/how-it-works"], ["demo", "/demo", "/en/demo"], ["research", "/nghien-cuu", "/en/research"], ["faq", "/hoi-dap", "/en/faq"],
  ["truong", "/cho-truong", "/en/for-schools"], ["hoc-sinh", "/cho-hoc-sinh", "/en/for-students"], ["bao-mat", "/du-lieu-va-bao-mat", "/en/security"],
  ["privacy", "/quyen-rieng-tu", "/en/privacy"], ["terms", "/dieu-khoan", "/en/terms"], ["contact", "/lien-he", "/en/contact"], ["sign-in", "/dang-nhap", "/en/sign-in"], ["vao", "/vao", "/en/vao"], ["404", "/khong-co-trang-nay", "/en/khong-co-trang-nay"]];
/** Chỗ không thể đứng yên mà không cắt chữ hoặc để một khoảng trống xấu: [trang, bộ chọn, vì sao]. Thêm vào đây phải kèm lý do. */
const NGOAI_LE = [];

function doKhung({ mo }) {
  for (const d of document.querySelectorAll("details")) { d.removeAttribute("name"); if (mo) d.open = true; }
  const ra = [];
  const di = (e, trongSvg) => {
    if (e.matches("script, style, link, meta, template, option, chu-t, chu-b, .chu-co-dinh > *, next-route-announcer, .turnstile-box, .cf-turnstile, iframe, [hidden]")) return;
    const s = getComputedStyle(e);
    if (s.display === "none") return;
    if (!/^(inline|contents)$/.test(s.display) || e.matches("img, svg, input, select, textarea, button")) {
      const r = e.getBoundingClientRect();
      const lop = typeof e.className === "string" ? e.className : "";
      ra.push({ the: e.localName + (lop ? `.${lop.trim().split(/\s+/).slice(0, 2).join(".")}` : ""), chu: (e.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 60),
        r: [r.left + scrollX, r.top + scrollY, r.width, r.height], cha: di.cha });
    }
    if (trongSvg || e instanceof SVGElement) return;
    const giu = di.cha; if (s.display !== "contents" && s.display !== "inline") di.cha = ra.length - 1;
    for (const c of e.children) di(c);
    di.cha = giu;
  };
  di.cha = -1;
  for (const c of document.body.children) di(c);
  return { ds: ra, ngang: document.documentElement.scrollWidth - innerWidth };
}

/** Mọi chữ mắt thấy, theo thứ tự trên trang (chữ của trang và chữ có sẵn được bật lên). */
function docChu(xem) {
  if (xem) document.documentElement.dataset.xem = xem;
  const ra = [];
  const di = (e) => {
    if (e.matches("script, style, template, option, chu-c, .visually-hidden, next-route-announcer, .turnstile-box, [hidden]")) return;
    const s = getComputedStyle(e);
    if (s.display === "none") return;
    if (e.localName === "chu-n") { const b = getComputedStyle(e, "::before"); if (xem && b.content.startsWith('"') && b.visibility === "visible") { const c = e.dataset[xem] ?? ""; if (/\p{L}/u.test(c)) ra.push(c); return; } }
    for (const n of e.childNodes) if (n.nodeType === 1) di(n); else if (n.nodeType === 3 && s.visibility === "visible" && /\p{L}/u.test(n.textContent)) ra.push(n.textContent);
  };
  di(document.body);
  if (xem) delete document.documentElement.dataset.xem;
  return ra.join(" ").replace(/\s+/g, " ").trim();
}

const may = await chromium.launch();
const viec = [];
if (goc !== "none") for (const [ten, vi, en] of CONG) for (const rong of [320, ...RONG]) viec.push({ ten, vi: goc + vi, en: goc + en, rong });
if (soi) for (const t of readdirSync(soi).filter((x) => x.endsWith("_vi.html")).sort()) {
  const en = t.replace("_vi.html", "_en.html");
  if (readdirSync(soi).includes(en)) for (const rong of RONG) viec.push({ ten: `soi/${t.replace("_vi.html", "")}`, vi: `file://${join(soi, t)}`, en: `file://${join(soi, en)}`, rong });
}
const chay = viec.filter((v) => v.ten.includes(chi));
const ketQua = [];

async function motTrang(t, v) {
  await t.setViewportSize({ width: v.rong, height: 900 });
  const do2 = {}, chu = {};
  for (const l of ["vi", "en"]) {
    await t.goto(v[l], { waitUntil: "load" });
    await t.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important}" });
    await t.evaluate(() => Promise.race([document.fonts.ready, new Promise((x) => setTimeout(x, 2000))]));
    // Phần tải sau (bản minh hoạ, <Suspense>) và phông của chữ ẩn: đợi tới khi số phần tử đứng yên.
    await t.evaluate(async (nhip) => { for (let cu = -1, i = 0; i < 20; i++) { const n = document.querySelectorAll("*").length + (document.querySelector("template[id^='B:'], .mp-cho") ? Math.random() : 0); if (n === cu) return; cu = n; await new Promise((x) => setTimeout(x, nhip)); } }, v.ten.startsWith("soi/") ? 60 : 300);
    do2[l] = [await t.evaluate(doKhung, {}), await t.evaluate(doKhung, { mo: true })];
    chu[l] = [await t.evaluate(docChu, null), await t.evaluate(docChu, l === "vi" ? "en" : "vi")];
  }
  for (const [l, kia] of [["vi", "en"], ["en", "vi"]]) {
    const [san, that] = [chu[l][1], chu[kia][0]];
    if (san === that) { khop++; continue; }
    const k = [...san].findIndex((c, i) => c !== that[i]), cat = (s) => s.slice(Math.max(0, k - 25), k + 60);
    ketQua.push({ ten: `${v.ten} ${v.rong} bấm ${kia}`, trang: v.ten, so: 0, lech: [], goc: [`chữ có sẵn khác chữ thật: «${cat(san)}» / «${cat(that)}»`] });
  }
  for (const [i, luc] of ["", " (mở hết)"].entries()) {
    const [a, b] = [do2.vi[i], do2.en[i]];
    const ten = `${v.ten} ${v.rong}${luc}`;
    if (i && a.ds.length === do2.vi[0].ds.length) continue; // không có hàng gấp nào
    const kq = { ten, trang: v.ten, so: a.ds.length, lech: [], goc: [] };
    if (a.ngang > 0 || b.ngang > 0) kq.goc.push(`tràn ngang VI ${a.ngang} EN ${b.ngang}`);
    if (a.ds.length !== b.ds.length || a.ds.some((x, k) => x.the !== b.ds[k].the)) {
      const k = a.ds.findIndex((x, j) => x.the !== b.ds[j]?.the);
      kq.goc.push(`khác cấu trúc ở #${k}: ${a.ds[k]?.the} «${a.ds[k]?.chu}» / ${b.ds[k]?.the} «${b.ds[k]?.chu}»`);
      kq.lech.push(k);
    } else {
      const co = new Set(), conLech = new Set();
      a.ds.forEach((x, k) => {
        const d = x.r.map((n, j) => b.ds[k].r[j] - n);
        if (d.some((n) => Math.abs(n) > LECH) && !NGOAI_LE.some(([tr, bo]) => ten.startsWith(tr) && x.the.startsWith(bo))) { kq.lech.push(k); if (Math.abs(d[2]) > LECH || Math.abs(d[3]) > LECH) co.add(k); }
      });
      for (const k of co) if (a.ds[k].cha >= 0) conLech.add(a.ds[k].cha);
      // Gốc của chuyện: phần tử nhỏ nhất đổi kích thước (cha của nó và các khối sau nó chỉ lệch theo).
      for (const k of co) if (!conLech.has(k)) { const [x, y] = [a.ds[k], b.ds[k]]; kq.goc.push(`${x.the} ${Math.round(y.r[2] - x.r[2])}x${Math.round(y.r[3] - x.r[3])} cha ${a.ds[x.cha]?.the} «${x.chu}» / «${y.chu}»`); }
      if (kq.lech.length && !kq.goc.length) { const k = kq.lech[0]; kq.goc.push(`chỉ dời: ${a.ds[k].the} ${a.ds[k].r.map(Math.round)} -> ${b.ds[k].r.map(Math.round)} «${a.ds[k].chu}»`); }
    }
    ketQua.push(kq);
  }
}
let n = 0, khop = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  const ctx = await may.newContext();
  await ctx.addCookies([{ name: "cm_dong_y", value: `v1.pt0.t${Math.floor(Date.now() / 1000)}`, url: goc === "none" ? "http://localhost" : goc }]);
  const t = await ctx.newPage();
  while (n < chay.length) { const v = chay[n++]; try { await motTrang(t, v); } catch (e) { ketQua.push({ ten: `${v.ten} ${v.rong}`, trang: v.ten, so: 0, lech: [0], goc: [`không đo được: ${String(e).slice(0, 160)}`] }); } }
}));
await may.close();

ketQua.sort((a, b) => a.ten.localeCompare(b.ten));
const hong = ketQua.filter((k) => k.lech.length || k.goc.length);
for (const k of hong) console.log(`TRƯỢT ${k.ten}: ${k.lech.length}/${k.so} phần tử lệch\n${k.goc.slice(0, 12).map((g) => `    ${g}`).join("\n")}`);
const trang = new Set(ketQua.map((k) => k.trang));
console.log(`TỔNG ${trang.size} trang, ${ketQua.length} lượt so, ${ketQua.reduce((s, k) => s + k.so, 0)} phần tử; ${hong.length} lượt có phần tử lệch, ở ${new Set(hong.map((k) => k.trang)).size} trang; ${khop} lượt chữ có sẵn khớp chữ thật.`);
if (hong.length) process.exit(1);
