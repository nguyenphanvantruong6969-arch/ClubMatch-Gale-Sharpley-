// NN3 (Truong, 2026-12-25): «animation transition ổn nhưng load chậm quá làm nó hơi lag». Đo người bấm VI / EN phải ĐỢI bao lâu, bằng Chromium thật.
//   node scripts/do-cho-ngon-ngu.mjs http://localhost:3000 [--chi-do] [--chi <chuỗi>]
// Từ lúc nhấn chuột tới: chữ mới đầu tiên thấy được, chữ mới cuối cùng rõ hẳn (cả màn hình), và lúc dữ liệu của máy chủ về và vào trang.
// Phần chờ được tách ra: gửi yêu cầu, máy chủ trả byte đầu, tải hết, dựng trang.
// Thoát 1 khi chữ mới đợi quá `MUC` (DESIGN.md mục 7). `--chi-do`: chỉ in.
import { chromium } from "playwright";

const ts = process.argv.slice(2);
const goc = ts.find((x) => x.startsWith("http")) ?? "http://localhost:3000";
const chiDo = ts.includes("--chi-do"), chi = ts.includes("--chi") ? ts[ts.indexOf("--chi") + 1] : "";
/** «gần»: mạng trong nước tới Singapore. «chậm»: điện thoại rẻ, 3G nhanh. */
const MAY = [
  { ten: "thường", cpu: 1, mang: goc.includes("localhost") ? { offline: false, latency: 60, downloadThroughput: 5_000_000, uploadThroughput: 1_000_000 } : null, trang: ["/", "/demo", "/hoi-dap", "/quyen-rieng-tu", "/dang-nhap"] },
  { ten: "chậm", cpu: 4, mang: { offline: false, latency: 300, downloadThroughput: 200_000, uploadThroughput: 90_000 }, trang: ["/", "/demo", "/quyen-rieng-tu"] },
];
/** Chữ mới đầu tiên và cuối cùng (ms). */
const MUC = { thường: { dau: 250, cuoi: 450 }, chậm: { dau: 400, cuoi: 800 } };

const may = await chromium.launch();
const loi = [], ra = [];

/** Ghi từng khung: mỗi ô chữ đang thấy đọc ra chữ gì và đậm bao nhiêu. */
const ghi = (t) => t.evaluate(() => {
  const g = (window.__c = { khung: [], bam: 0, chay: true });
  const dam = (e) => { let o = Number(/(?:\/|rgba\(.*,) ?([\d.]+)\)$/.exec(getComputedStyle(e).color)?.[1] ?? 1); for (let x = e; x; x = x.parentElement) o *= Number(getComputedStyle(x).opacity); return o; };
  const o = [...document.querySelectorAll("main chu-n")].filter((e) => { if (e.closest("chu-b")) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom < innerHeight && e.checkVisibility({ visibilityProperty: true }); }).slice(0, 40);
  g.so = o.length;
  // Chữ người dùng thấy: bản đang hiện, dù là chữ của trang hay bản giữ chỗ được bật lên.
  const doc = (e) => {
    const c = e.querySelector(":scope > chu-t"), b = e.querySelector(":scope > chu-b");
    if (!c || getComputedStyle(c).visibility !== "hidden") return c?.textContent ?? e.textContent;
    return b ? b.textContent : (e.dataset.en ?? e.dataset.vi);
  };
  const damThay = (e) => { const c = e.querySelector(":scope > chu-t"); return dam(c && getComputedStyle(c).visibility !== "hidden" ? c : e); };
  const cu = o.map(doc);
  addEventListener("pointerdown", () => { g.bam ||= performance.now(); }, { capture: true });
  const vong = () => {
    if (g.bam) g.khung.push({ x: performance.now(), o: o.map((e, i) => (e.isConnected ? [doc(e) !== cu[i], damThay(e)] : [true, 1])), l: document.documentElement.lang });
    if (g.chay) requestAnimationFrame(vong);
  };
  requestAnimationFrame(vong);
  performance.clearResourceTimings(); performance.setResourceTimingBufferSize(1000);
});
const doc = (t) => t.evaluate(() => {
  const g = window.__c; g.chay = false;
  const dau = g.khung.find((k) => k.o.some(([m, d]) => m && d > 0.3)), cuoi = g.khung.find((k) => k.o.every(([m, d]) => m && d > 0.95)), xong = g.khung.find((k) => k.l !== g.khung[0].l);
  const y = performance.getEntriesByType("resource").filter((r) => /[?&]_rsc\b/.test(r.name) && new URL(r.name).pathname === location.pathname)[0];
  const r = (n) => (n === undefined ? null : Math.round(n - g.bam));
  // Chữ mới đã hiện thì không được lùi về chữ cũ lúc dữ liệu vào trang.
  const lui = g.khung.slice(g.khung.indexOf(cuoi)).some((k) => k.o.some(([m, d]) => !m || d < 0.9));
  return { lui: cuoi ? lui : false, so: g.so, dau: r(dau?.x), cuoi: r(cuoi?.x), xong: r(xong?.x), gui: r(y?.requestStart || y?.startTime), byte: r(y?.responseStart || undefined), het: r(y?.responseEnd), kb: y ? Math.round(y.encodedBodySize / 102.4) / 10 : null, kbTho: y ? Math.round(y.decodedBodySize / 1024) : null };
});

try {
  for (const m of MAY) for (const duong of m.trang) {
    const ctx = await may.newContext({ viewport: { width: 1280, height: 800 } });
    await ctx.addCookies([{ name: "cm_dong_y", value: `v1.pt0.t${Math.floor(Date.now() / 1000)}`, url: goc }]);
    const t = await ctx.newPage();
    if (!`${m.ten} ${duong}`.includes(chi)) { await ctx.close(); continue; }
    await t.goto(goc + duong, { waitUntil: "load" });
    await t.waitForFunction(() => !document.querySelector("template[id^='B:']") && Object.keys(document.querySelector(".lang-switch a")).some((k) => k.startsWith("__reactProps")));
    await t.waitForTimeout(1200);
    const cdp = await ctx.newCDPSession(t);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: m.cpu });
    if (m.mang) { await cdp.send("Network.enable"); await cdp.send("Network.emulateNetworkConditions", m.mang); }
    for (const [lan, l] of [["lần đầu", "en"], ["lần hai", "vi"], ["lần ba", "en"]]) {
      await ghi(t);
      const h = await t.locator(`.header-tools > .cd-rong .lang-switch a[lang=${l}]`).boundingBox();
      await t.mouse.click(h.x + h.width / 2, h.y + h.height / 2);
      await t.waitForFunction((x) => document.documentElement.lang === x, l, { timeout: 20_000 });
      await t.waitForTimeout(500);
      const r = await doc(t);
      ra.push({ may: m.ten, ...r });
      const cham = r.lui || r.dau === null || r.cuoi === null || r.dau > MUC[m.ten].dau || r.cuoi > MUC[m.ten].cuoi;
      if (cham) loi.push(`${m.ten} ${duong} ${lan}`);
      console.log(`${cham ? "TRƯỢT" : "ổn   "} ${m.ten} ${duong} sang ${l}, ${lan}: chữ đầu ${r.dau} ms, chữ cuối ${r.cuoi} ms (${r.so} ô)${r.lui ? ", CÓ NHÁY LẠI" : ""} | yêu cầu đi ${r.gui}, byte đầu ${r.byte}, tải hết ${r.het}, vào trang ${r.xong} ms, ${r.kb} KB nén, ${r.kbTho} KB`);
    }
    await ctx.close();
  }
} finally { await may.close(); }
const giua = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
for (const m of MAY) { const k = ra.filter((x) => x.may === m.ten); if (k.length) console.log(`GIỮA ${m.ten}: chữ đầu ${giua(k.map((x) => x.dau))} ms, chữ cuối ${giua(k.map((x) => x.cuoi))} ms, byte đầu ${giua(k.map((x) => x.byte))} ms, vào trang ${giua(k.map((x) => x.xong))} ms`); }
if (loi.length && !chiDo) { console.error(`${loi.length} lần chữ mới tới chậm hơn mức.`); process.exit(1); }
