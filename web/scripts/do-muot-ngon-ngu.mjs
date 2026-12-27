// NN2: đo độ mượt khi bấm VI / EN bằng Chromium thật trên bản đã build.
//   node scripts/do-muot-ngon-ngu.mjs http://localhost:3000 [--chi-do]
// Mỗi khung hình ghi lại: nút, chữ, độ đậm của chữ và chỗ đứng của các khối đang thấy. In ra: bao lâu thì nút phản ứng, bao lâu thì chữ mới
// hiện (NN3: không đợi máy chủ), lúc thay chữ thì chữ cũ còn đậm bao nhiêu, khối nhảy xa nhất trong MỘT khung, khung chậm nhất, tệp phông chữ phải tải sau khi bấm.
// Thoát 1 khi vượt mức ở `MUC` (DESIGN.md mục 7). `--chi-do`: chỉ in, không xét.
import { chromium } from "playwright";

const goc = process.argv[2] ?? "http://localhost:3000";
const chiDo = process.argv.includes("--chi-do");
const CO = [{ ten: "1280", viewport: { width: 1280, height: 800 } }, { ten: "360", viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }];
const MAY = [{ ten: "thường", cpu: 1 }, { ten: "chậm", cpu: 4, mang: { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 90_000 } }];
/** Máy chậm chỉ đo trang nhiều phần tử nhất và trang nhiều chữ nhất, để cả lượt đo khoảng một phút. */
const TRANG = [["/", "/en", true], ["/quyen-rieng-tu", "/en/privacy", true], ["/demo", "/en/demo"], ["/hoi-dap", "/en/faq"]];
/** Nút phản ứng (ms); độ đậm của chữ lúc thay (0 tới 1); bước nhảy của một khối trong một khung (px, máy thường); phông tải sau khi bấm; chữ mờ quá nửa trong bao lâu (ms). */
const MUC = { nut: 100, dam: 0.2, nhay: 1, phong: 0, mo: { thường: 350, chậm: 650 } };

const may = await chromium.launch();
const loi = [];
const mo = async (co, m, them = {}) => {
  const ctx = await may.newContext({ viewport: co.viewport, hasTouch: co.hasTouch, isMobile: co.isMobile, ...them });
  await ctx.addCookies([{ name: "cm_dong_y", value: `v1.pt0.t${Math.floor(Date.now() / 1000)}`, url: goc }]);
  const t = await ctx.newPage();
  t.on("pageerror", (e) => loi.push(`${co.ten} ${t.url()}: ${String(e).slice(0, 200)}`));
  const cdp = await ctx.newCDPSession(t);
  return { ctx, t, cdp, siet: async () => { if (m.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: m.cpu }); if (m.mang) { await cdp.send("Network.enable"); await cdp.send("Network.emulateNetworkConditions", m.mang); } } };
};
const nut = async (t, l) => {
  const dau = t.locator(`.header-tools > .cd-rong .lang-switch a[lang=${l}]`);
  if (await dau.isVisible()) return dau;
  if (!(await t.evaluate(() => document.querySelector("#site-menu").matches(":popover-open")))) { await t.locator(".menu-btn").click(); await t.waitForTimeout(300); }
  return t.locator(`#site-menu .lang-switch a[lang=${l}]`);
};

/** Bắt đầu ghi từng khung ngay trước khi bấm. */
const ghi = (t) => t.evaluate(() => {
  const mang = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const thay = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; };
  // Chữ nằm trong ô giữ chỗ (chu-n, chu-t): lấy phần tử có khung gần nhất. Bỏ bản ẩn của ngôn ngữ kia.
  const khung = (e) => { let x = e; while (x && getComputedStyle(x).display === "contents") x = x.parentElement; return x; };
  const khoi = [...new Set([...document.querySelectorAll("main *")].filter((e) => mang(e) && !e.closest("svg, option, script, chu-b")).map(khung))].filter((e) => thay(e) && e.checkVisibility({ visibilityProperty: true })).slice(0, 80);
  // Chỗ đứng chỉ xét khối: liên kết hay chữ đậm giữa câu có thể sang dòng khác, vì hai ngôn ngữ xếp từ khác nhau.
  const laKhoi = khoi.map((e) => getComputedStyle(e).display !== "inline");
  // Độ đậm: độ mờ của mọi lớp bọc nhân độ trong của màu chữ (chữ trong nút mờ bằng màu).
  const dam = (e) => { let o = Number(/(?:\/|rgba\(.*,) ?([\d.]+)\)$/.exec(getComputedStyle(e).color)?.[1] ?? 1); for (let x = e; x; x = x.parentElement) o *= Number(getComputedStyle(x).opacity); return o; };
  const g = (window.__g = { khung: [], dai: [], phong: [], doi: [], bam: 0, chay: true });
  const nutChon = () => [...document.querySelectorAll(".lang-switch a[aria-current=true]")].map((a) => a.lang).join();
  addEventListener("pointerdown", () => { g.bam ||= performance.now(); g.nut0 ??= nutChon(); }, { capture: true });
  // NN3: chữ thay cho mắt vào lúc `<html data-xem>` đổi: đọc độ đậm ngay lúc đó, trước khi vẽ.
  new MutationObserver(() => { const x = khoi.filter((e) => e.isConnected && thay(e) && e.closest("chu-n")).slice(0, 25).map((e) => [dam(e), e.textContent.slice(0, 40)]).sort((a, b) => b[0] - a[0])[0]; if (x) g.doi.push({ t: performance.now(), dam: x[0], chu: x[1] }); })
    .observe(document.documentElement, { attributeFilter: ["data-xem"] });
  try { new PerformanceObserver((l) => g.dai.push(...l.getEntries().map((e) => Math.round(e.duration)))).observe({ type: "longtask" }); } catch {}
  const dauTrang = [...document.querySelectorAll(".site-header .wrap > *, .site-header .nav-link, .header-tools > *")];
  const e_chu = () => { const x = document.querySelector(".ll-clb chu-t"); return x ? [...x.parentElement.parentElement.children].map((c) => `${c.localName}.${getComputedStyle(c).display}.${Math.round(c.getBoundingClientRect().height * 10) / 10}`) : null; };
  const vong = (ts) => {
    g.khung.push({ ts, x: khoi.map((e) => { if (!e.closest(".ll-clb")) return null; return [e, e.parentElement, e.closest(".ll-clb")].map((c) => { const r = c.getBoundingClientRect(), k = getComputedStyle(c); return `${c.localName} ${c.isConnected} ${k.display} top=${r.top.toFixed(2)} h=${r.height.toFixed(2)} w=${r.width.toFixed(2)} tr=${k.translate} tf=${k.transform} as=${k.alignSelf} va=${k.verticalAlign} ff=${k.fontFamily.slice(0, 20)} lh=${k.lineHeight} attr=${[...c.attributes].map((a) => a.name).join(",")} an=${c.getAnimations().map((a) => a.effect.getKeyframes().map((f) => Object.keys(f).filter((n) => !["offset", "computedOffset", "easing", "composite"].includes(n)).join("/"))[0]).join("+")}`; }).join(" || "); }), chan: [document.documentElement.scrollHeight, innerHeight, document.querySelector("#site-menu")?.matches(":popover-open"), Math.round((document.querySelector(".logo-lon")?.getBoundingClientRect().top ?? 0) * 10) / 10, Math.round((document.querySelector(".logo-lon")?.getBoundingClientRect().height ?? 0) * 10) / 10, [...document.querySelectorAll(".ll-clb")].slice(0, 3).map((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return `${r.top.toFixed(1)}/${r.height.toFixed(1)} s=${c.scale} o=${c.opacity} h=${e.matches(":hover")} ${e.getAnimations().map((a) => `${a.animationName ?? "chuyển"}:${a.playState}:${Math.round(a.currentTime)}`).join("+")}`; }).join(" | "), JSON.stringify(e_chu())].join(" ; "), cuon: scrollY, nut: nutChon(), lang: document.documentElement.lang, xem: document.documentElement.dataset.xem, dam: khoi.filter((e) => e.isConnected).slice(0, 6).reduce((a, e) => Math.max(a, dam(e)), 0), y: khoi.map((e, i) => (laKhoi[i] && e.isConnected ? e.getBoundingClientRect().top : null)), dau: dauTrang.map((e) => Math.round(e.getBoundingClientRect().left * 10)).join() });
    if (g.chay) requestAnimationFrame(vong);
  };
  g.ten = khoi.map((e) => {
    const chay = document.getAnimations().filter((a) => a.effect?.target?.contains?.(e)).map((a) => `${a.animationName ?? "khác"} ${a.playState} ${Math.round(a.currentTime)}`);
    return `${e.localName}.${e.className}<${e.parentElement?.parentElement?.className}> «${e.textContent.slice(0, 40)}» [${chay.join("; ")}]`;
  });
  requestAnimationFrame(vong);
  g.phong0 = performance.now();
});
const tong = (t) => t.evaluate(() => {
  const g = window.__g; g.chay = false;
  const k = g.khung.filter((f) => f.ts >= g.bam - 20);
  let nhay = 0, nhayO = "", cham = 0, giat = 0;
  for (let i = 1; i < k.length; i++) {
    const d = k[i].ts - k[i - 1].ts; if (d > cham) cham = d; if (d > 34) giat++;
    k[i].y.forEach((y, j) => { const c = k[i - 1].y[j]; if (y !== null && c !== null) if (Math.abs(y - c) > nhay) { nhay = Math.abs(y - c); nhayO = `TRƯỚC [${k[i - 1].x[j]}] SAU [${k[i].x[j]}] ${g.ten[j]} (đỉnh ${c.toFixed(1)} → ${y.toFixed(1)}, cuộn ${k[i - 1].cuon} → ${k[i].cuon}, lúc ${Math.round(k[i].ts - g.bam)} ms, cùng nhảy ${k[i].y.filter((v, n) => v !== null && k[i - 1].y[n] !== null && Math.abs(v - k[i - 1].y[n]) > 1).length}/${k[i].y.filter((v) => v !== null).length})`; } });
  }
  const mo = k.slice(1).reduce((a, f, i) => a + (f.dam < 0.5 ? f.ts - k[i].ts : 0), 0);
  const dau = k.find((f) => f.nut !== g.nut0), chu = k.find((f) => f.xem !== k[0].xem), may = k.find((f) => f.lang !== k[0].lang);
  return {
    nut: dau ? Math.round(dau.ts - g.bam) : null, chu: chu ? Math.round(chu.ts - g.bam) : null, may: may ? Math.round(may.ts - g.bam) : null, dam: g.doi[0] ? Number(g.doi[0].dam.toFixed(2)) : null, nhay: Math.round(nhay), nhayO, damO: g.doi[0]?.chu ?? "",
    mo: Math.round(mo), cham: Math.round(cham), giat, dai: g.dai.filter((x) => x >= 50), dauTrangDoi: new Set(k.map((f) => f.dau)).size - 1,
    phong: performance.getEntriesByType("resource").filter((r) => /woff2/.test(r.name) && r.startTime > g.phong0).map((r) => Math.round(r.responseEnd - g.bam)),
  };
});
const bam = async (t, o) => { const h = await o.boundingBox(); await t.mouse.click(h.x + h.width / 2, h.y + h.height / 2); };

async function motLan(co, m, duong, sang) {
  const { ctx, t, siet } = await mo(co, m);
  await t.goto(goc + duong, { waitUntil: "load" });
  await t.waitForFunction(() => !document.querySelector("template[id^='B:']")); // hết khung chờ
  await t.waitForFunction(() => Object.keys(document.querySelector(".lang-switch a")).some((k) => k.startsWith("__reactProps")));
  await t.waitForTimeout(900); // hiệu ứng vào trang đã xong, máy đã rảnh
  if (/hoi-dap|faq/.test(duong)) await t.locator(".faq-item summary").nth(1).click();
  await t.evaluate(() => scrollTo({ top: Math.min(500, (document.documentElement.scrollHeight - innerHeight) / 2), behavior: "instant" }));
  const o = await nut(t, sang);
  await siet();
  await t.waitForTimeout(500);
  await ghi(t);
  await t.waitForTimeout(100);
  await bam(t, o);
  await t.waitForFunction((l) => document.documentElement.lang === l, sang, { timeout: 20_000 });
  await t.waitForTimeout(700);
  const r = await tong(t);
  await ctx.close();
  const ten = `${co.ten} ${m.ten} ${duong} sang ${sang}`;
  const hong = [r.nut === null || r.nut > MUC.nut ? "nút" : "", r.dam > MUC.dam ? "đậm" : "", m.cpu === 1 && r.nhay > MUC.nhay ? "nhảy" : "", r.phong.length > MUC.phong ? "phông" : "", r.dauTrangDoi ? "đầu trang" : "", r.mo > MUC.mo[m.ten] ? "mờ lâu" : ""].filter(Boolean);
  if (hong.length) loi.push(`${ten}: ${hong.map((h) => (h === "nhảy" ? `nhảy ở ${r.nhayO}` : h === "đậm" ? `đậm ở «${r.damO}»` : h)).join(", ")}`);
  console.log(`${hong.length ? "TRƯỢT" : "ổn   "} ${ten}: nút ${r.nut} ms, chữ ${r.chu} ms, dữ liệu máy chủ vào trang ${r.may} ms, đậm lúc thay ${r.dam}, mờ quá nửa ${r.mo} ms, nhảy ${r.nhay} px, khung chậm nhất ${r.cham} ms, khung trên 34 ms: ${r.giat}, việc dài [${r.dai}], phông tải sau khi bấm [${r.phong}], đầu trang đổi ${r.dauTrangDoi}`);
}

/** Bấm qua lại năm lần liền: khung chậm nhất và trạng thái cuối. */
async function lienTuc(co, m) {
  const { ctx, t, siet } = await mo(co, m);
  await t.goto(`${goc}/demo`, { waitUntil: "load" });
  await t.waitForFunction(() => !document.querySelector("template[id^='B:']")); // hết khung chờ
  await t.waitForTimeout(1200);
  const a = await nut(t, "en"), b = await nut(t, "vi");
  await siet();
  await ghi(t);
  for (const x of [a, b, a, b, a]) { await bam(t, x); await t.waitForTimeout(130); }
  await t.waitForFunction(() => document.documentElement.lang === "en" && document.querySelector("h1").textContent === "Try the algorithm", undefined, { timeout: 30_000 });
  await t.waitForTimeout(900);
  const r = await tong(t);
  const sot = await t.evaluate(() => document.getAnimations().filter((x) => x.effect?.target?.closest?.("main") && x.playState !== "finished" && x.effect.getTiming().iterations !== Infinity).length
    + [...document.querySelectorAll("main *")].filter((e) => e.checkVisibility() && Number(getComputedStyle(e).opacity) < 1 && !e.closest("svg, [disabled]")).length);
  if (sot) loi.push(`${co.ten} ${m.ten} bấm liên tục: còn ${sot} phần tử mờ hoặc đang chạy`);
  console.log(`${sot ? "TRƯỢT" : "ổn   "} ${co.ten} ${m.ten} bấm năm lần liền: nhảy ${r.nhay} px, khung chậm nhất ${r.cham} ms, khung trên 34 ms: ${r.giat}, việc dài [${r.dai}], còn mờ hoặc đang chạy ${sot}`);
  await ctx.close();
}

/** Người chọn giảm chuyển động: chữ thay ngay, không hiệu ứng nào chạy. */
async function giamChuyenDong(co) {
  const { ctx, t } = await mo(co, MAY[0], { reducedMotion: "reduce" });
  await t.goto(`${goc}/hoi-dap`, { waitUntil: "load" });
  await t.waitForFunction(() => !document.querySelector("template[id^='B:']")); // hết khung chờ
  await t.waitForTimeout(500);
  const o = await nut(t, "en");
  await t.evaluate(() => { window.__chay = 0; const g = Element.prototype.animate; Element.prototype.animate = function (...a) { window.__chay++; return g.apply(this, a); }; });
  await bam(t, o);
  await t.waitForFunction(() => document.documentElement.lang === "en");
  await t.waitForTimeout(100);
  const n = await t.evaluate(() => window.__chay);
  if (n) loi.push(`${co.ten} giảm chuyển động: ${n} hiệu ứng vẫn chạy`);
  console.log(`${n ? "TRƯỢT" : "ổn   "} ${co.ten} giảm chuyển động: ${n} hiệu ứng`);
  await ctx.close();
}

try {
  // Lần lượt, không chạy song song: đo thời gian khi máy đang bận việc khác thì số không còn nghĩa.
  for (const co of CO) for (const m of MAY) {
    for (const [vi, en] of TRANG.filter((x) => m.cpu === 1 || x[2])) { await motLan(co, m, vi, "en"); await motLan(co, m, en, "vi"); }
    await lienTuc(co, m);
  }
  await giamChuyenDong(CO[0]);
} finally {
  await may.close();
}
if (loi.length) {
  console.error(`\n${loi.length} chỗ chưa mượt:\n${loi.join("\n")}`);
  if (!chiDo) process.exit(1);
}
