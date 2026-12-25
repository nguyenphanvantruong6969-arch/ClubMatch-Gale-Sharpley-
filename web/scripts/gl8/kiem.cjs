/* eslint-disable @typescript-eslint/no-require-imports -- tập lệnh CommonJS chạy tay */
// GL8: đo trên trang thật (máy thử web/scripts/gl4): axe-core (WCAG A/AA tới 2.2), tràn ngang, chữ dưới 15px, đích bấm nhỏ,
// số nút tô đầy, số h1. Sáng và tối, 360 và 1280 px.
//   node web/scripts/gl8/kiem.cjs <thư mục phiên> <cấu hình.json {vai:{tên:[đường]}}> <tệp ra .json>
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const [thu, cauHinh, ra] = process.argv.slice(2);
const GOC = "https://clubmatch.gl4.test";
const AXE = fs.readFileSync(path.join(__dirname, "../../node_modules/axe-core/axe.min.js"), "utf8");
const { vai } = JSON.parse(fs.readFileSync(cauHinh, "utf8"));

function do_trang() {
  const thay = (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest(".visually-hidden, .skip-link");
  const nho = [];
  const di = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = di.nextNode(); n; n = di.nextNode()) {
    const e = n.parentElement;
    if (!n.textContent.trim() || !thay(e) || e.closest("script, style, option, svg")) continue;
    const co = parseFloat(getComputedStyle(e).fontSize);
    if (co < 14.9) nho.push(`${co}px ${e.tagName.toLowerCase()}.${e.getAttribute("class") ?? ""} «${n.textContent.trim().slice(0, 30)}»`);
  }
  const bam = [...document.querySelectorAll("a[href], button, input:not([type=hidden]), select, textarea, summary")].filter(thay);
  const duoi = (h) => bam.filter((e) => {
    // Liên kết nằm trong câu chữ được miễn (WCAG 2.5.8). Ô chọn / tích đo theo nhãn bao nó.
    if (e.tagName === "A" && getComputedStyle(e).display === "inline" && e.parentElement.textContent.trim().length > e.textContent.trim().length) return false;
    const x = e.matches("input[type=radio], input[type=checkbox]") ? e.closest("label") ?? e : e;
    const r = x.getBoundingClientRect();
    return r.width > 0 && (r.height < h - 0.5 || r.width < 23.5);
  }).map((e) => `${e.tagName.toLowerCase()}.${e.getAttribute("class") ?? ""} ${Math.round(e.getBoundingClientRect().height)}px «${(e.innerText || e.getAttribute("aria-label") || e.name || "").trim().slice(0, 30)}»`);
  return {
    tran: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    h1: [...document.querySelectorAll("h1")].filter(thay).length,
    lang: document.documentElement.lang,
    tieuDe: document.title,
    chuNho: [...new Set(nho)],
    duoi24: duoi(24),
    duoi48: duoi(48),
    nutChinh: [...document.querySelectorAll("main .btn-primary")].filter(thay).length,
    toi: getComputedStyle(document.body).backgroundColor,
  };
}

(async () => {
  const co = fs.existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {};
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { ...co, proxy: { server: process.env.HTTPS_PROXY, bypass: ".gl4.test" } } : co);
  const kq = [];
  for (const che of ["light", "dark"]) for (const rong of [360, 1280]) for (const [ai, ds] of Object.entries(vai)) {
    const tep = `${thu}/${ai}.json`;
    const ctx = await b.newContext({ viewport: { width: rong, height: 800 }, ignoreHTTPSErrors: true, bypassCSP: true, reducedMotion: "reduce",
      locale: "vi-VN", ...(fs.existsSync(tep) ? { storageState: tep } : {}) });
    await ctx.addCookies([{ name: "cm_theme", value: che, domain: "clubmatch.gl4.test", path: "/" }]);
    const p = await ctx.newPage();
    for (const d of ds) {
      await p.goto(GOC + d, { waitUntil: "load", timeout: 30000 });
      await p.waitForLoadState("networkidle", { timeout: 2500 }).catch(() => {});
      await p.waitForFunction(() => !document.querySelector('main [class*="skel"]'), null, { timeout: 8000 }).catch(() => {});
      await p.waitForTimeout(400);
      const x = await p.evaluate(do_trang);
      await p.addScriptTag({ content: AXE });
      const axe = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }))
        .violations.map((v) => ({ id: v.id, muc: v.impact, so: v.nodes.length, vd: v.nodes.slice(0, 3).map((n) => `${n.target.join(" ")} :: ${(n.any[0]?.message ?? n.all[0]?.message ?? "").slice(0, 120)}`) })));
      kq.push({ che, rong, ai, d, ...x, axe });
    }
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(ra, JSON.stringify(kq, null, 1));
  const gom = (f) => kq.flatMap((k) => f(k).map((x) => [x, `${k.che} ${k.rong} ${k.d}`]));
  const dem = (ds) => Object.entries(ds.reduce((m, [x, o]) => ({ ...m, [x]: [...(m[x] ?? []), o] }), {})).sort((a, b) => b[1].length - a[1].length);
  console.log(`đo ${kq.length} lượt trang`);
  for (const [ten, f] of [["axe", (k) => k.axe.map((v) => `${v.id} (${v.muc})`)], ["chữ<15px", (k) => k.chuNho], ["đích<24px", (k) => k.duoi24],
    ["tràn", (k) => (k.tran > 0 ? [`${k.tran}px`] : [])], ["h1≠1", (k) => (k.h1 === 1 ? [] : [`${k.h1}`])], ["nút chính>1", (k) => (k.nutChinh > 1 ? [`${k.nutChinh}`] : [])]]) {
    const r = dem(gom(f));
    console.log(`\n== ${ten}: ${r.length} loại`);
    for (const [x, o] of r.slice(0, 20)) console.log(`${o.length}× ${x}   vd: ${o[0]}`);
  }
})();
