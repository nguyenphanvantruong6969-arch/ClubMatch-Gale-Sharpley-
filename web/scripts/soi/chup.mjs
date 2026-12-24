// Chụp mọi tệp HTML trong <thư mục> ở 360 và 1280 px (thêm bản đêm khi có --toi), in số đo mỗi trang và ghi metrics.json.
//   node scripts/soi/chup.mjs scripts/soi/out [--toi]
// tran: tràn ngang (px); cao: chiều cao trang; h2, mo_chu (ký tự .muted/.hint), nut, chinh (nút chính), o_nhap, mo_san (<details> mở):
// chỉ đếm thứ đang thấy (không tính trong <details> đóng); dung: (1280) phần bề rộng .wrap thật sự dùng, trung vị theo từng dải cao 80px.
import { createRequire } from "node:module";
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const ts = process.argv.slice(2);
const ra = resolve(ts.find((x) => !x.startsWith("--")) ?? "scripts/soi/out");
const giaoDien = ts.includes("--toi") ? ["light", "dark"] : ["light"];
const viec = readdirSync(ra).filter((x) => x.endsWith(".html")).sort().flatMap((tep) => [360, 1280].map((rong) => ({ tep, rong })));

function doDem() {
  const thay = (e) => e.checkVisibility({ visibilityProperty: true }) && !e.closest(".visually-hidden");
  const loc = (s) => [...document.querySelectorAll(s)].filter(thay);
  const moChu = loc(".muted, .hint").filter((e) => !e.parentElement.closest(".muted, .hint"))
    .reduce((n, e) => n + e.innerText.replace(/\s+/g, " ").trim().length, 0);
  let dung = null;
  const khung = document.querySelector("main .wrap");
  if (khung && window.innerWidth >= 1000) {
    const cs = getComputedStyle(khung);
    const r = khung.getBoundingClientRect();
    const trai = r.left + parseFloat(cs.paddingLeft);
    const phai = r.right - parseFloat(cs.paddingRight);
    const hinh = [];
    const di = document.createTreeWalker(khung, NodeFilter.SHOW_TEXT);
    for (let n = di.nextNode(); n; n = di.nextNode()) {
      if (!n.textContent.trim() || !thay(n.parentElement)) continue;
      const v = document.createRange();
      v.selectNodeContents(n);
      hinh.push(...[...v.getClientRects()].map((h) => [h, n.parentElement]));
    }
    for (const e of loc("main .wrap :is(input:not([type=hidden]), select, textarea, button, .btn, img, svg)")) hinh.push([e.getBoundingClientRect(), e]);
    const dai = new Map();
    for (const [h, e] of hinh) {
      if (!h.width || !h.height) continue;
      // Chữ bị khung cuộn cắt thì chỉ tính tới mép khung.
      let mep = Math.min(h.right, phai);
      const cuon = e.closest(".table-wrap");
      if (cuon) mep = Math.min(mep, cuon.getBoundingClientRect().right);
      for (let i = Math.floor((h.top + scrollY) / 80); i <= Math.floor((h.bottom - 1 + scrollY) / 80); i++) dai.set(i, Math.max(dai.get(i) ?? trai, mep));
    }
    const meps = [...dai.values()].sort((a, b) => a - b);
    if (meps.length) {
      const g = meps.length >> 1;
      const giua = meps.length % 2 ? meps[g] : (meps[g - 1] + meps[g]) / 2;
      dung = Math.round((100 * (giua - trai)) / (phai - trai)) / 100;
    }
  }
  // Cỡ chữ nhỏ nhất đang thấy, tính theo px thật (chữ trong SVG nhân theo tỉ lệ viewBox).
  let chuNho = null;
  const di2 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = di2.nextNode(); n; n = di2.nextNode()) {
    const e = n.parentElement;
    if (!n.textContent.trim() || !thay(e) || e.closest("script, style, option")) continue;
    const m = e instanceof SVGElement && e.getScreenCTM ? e.getScreenCTM() : null;
    const co = Math.round(parseFloat(getComputedStyle(e).fontSize) * (m ? Math.hypot(m.a, m.b) : 1) * 10) / 10;
    if (!chuNho || co < chuNho[0]) chuNho = [co, `${e.tagName.toLowerCase()}.${e.getAttribute("class") ?? ""}: ${n.textContent.trim().slice(0, 30)}`];
  }
  return {
    chu_nho: chuNho?.[0] ?? null,
    chu_nho_o: chuNho && chuNho[0] < 15 ? JSON.stringify(chuNho[1]) : null,
    tran: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
    cao: document.documentElement.scrollHeight,
    h2: loc("h2").length,
    mo_chu: moChu,
    nut: loc("button, .btn, input[type=submit]").length,
    chinh: loc(".btn-primary").length,
    o_nhap: loc("input:not([type=hidden]):not([type=submit]), select, textarea").length,
    mo_san: loc("details[open]").length,
    dung,
  };
}

// Máy phiên đám mây cài sẵn Chromium ở đây, có thể khác bản mà gói playwright đòi.
const may = process.env.CHROMIUM ?? (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
const trinhDuyet = await chromium.launch(may ? { executablePath: may } : {});
const soDo = [];
let i = 0;
async function tho() {
  const trang = await trinhDuyet.newPage();
  while (i < viec.length) {
    const { tep, rong } = viec[i++];
    await trang.setViewportSize({ width: rong, height: 800 });
    await trang.goto(`file://${join(ra, tep)}`);
    await trang.addStyleTag({ content: "*,*::before,*::after{transition:none!important}" });
    for (const che of giaoDien) {
      await trang.evaluate(async (c) => { document.documentElement.dataset.theme = c; await document.fonts.ready; }, che);
      if (che === "light") soDo.push({ trang: tep.replace(".html", ""), rong, ...(await trang.evaluate(doDem)) });
      await trang.screenshot({ path: join(ra, tep.replace(".html", `_${rong}_${che}.png`)), fullPage: true });
    }
  }
  await trang.close();
}
await Promise.all(Array.from({ length: 4 }, tho));
await trinhDuyet.close();
soDo.sort((a, b) => a.trang.localeCompare(b.trang) || a.rong - b.rong);
writeFileSync(join(ra, "metrics.json"), JSON.stringify(soDo, null, 1));
for (const { trang, rong, ...m } of soDo) {
  console.log(`${trang} ${rong}: ${Object.entries(m).filter(([, v]) => v !== null).map(([k, v]) => `${k}=${v}`).join(" ")}`);
}
console.log("xong", ra);
