// NM4 (Truong, 2026-12-30: «các element phải align với nhau bao gồm cả nút»): đo độ thẳng hàng trên mọi cảnh soi, bằng Chromium thật.
//   node scripts/kiem-thang-hang.mjs --soi scripts/soi/out
// 1. Từ 64rem: chữ hoặc đường kẻ đầu cột phụ nằm trên mép trên của tờ trắng.
// 2. Bảng rộng đúng bằng cột chứa nó: mép trái, mép phải trùng với nút, chữ và danh sách bên cạnh.
// 3. Các nút và ô nhập cùng một hàng thẳng tâm.
// 4. Trong một danh sách hàng, hoặc mọi hàng có hình, hoặc không hàng nào, để chữ thẳng một mép.
import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const ts = process.argv.slice(2);
const soi = resolve(ts.includes("--soi") ? ts[ts.indexOf("--soi") + 1] : "scripts/soi/out");
const may = process.env.CHROMIUM ?? (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
const trinhDuyet = await chromium.launch(may ? { executablePath: may, args: ["--no-sandbox"] } : {});
const loi = new Set();
const dem = { cot: 0, bang: 0, nut: 0, hang: 0 };

const do_ = () => {
  const ra = { loi: [], cot: 0, bang: 0, nut: 0, hang: 0 };
  const thay = (e) => e.checkVisibility({ visibilityProperty: true }) && !e.closest(".visually-hidden, [inert]") && e.getBoundingClientRect().height > 2;
  const chu = (e) => (e.innerText || e.type || e.className || e.localName).toString().trim().replace(/\s+/g, " ").slice(0, 30);

  for (const h of document.querySelectorAll(".hai-cot")) {
    const [chinh, phu] = [h.querySelector(":scope > .cot-chinh"), h.querySelector(":scope > .cot-phu")];
    if (!chinh || !phu || !thay(chinh) || !thay(phu)) continue;
    const [a, b] = [chinh.getBoundingClientRect(), phu.getBoundingClientRect()];
    if (b.left < a.right - 5) continue; // xếp dọc
    if (getComputedStyle(phu).position === "sticky") continue; // đứng yên khi cuộn, cao độ riêng
    ra.cot++;
    // Đỉnh nhìn thấy: đường kẻ đầu danh sách, hoặc đỉnh chữ hoa của dòng đầu.
    let e = phu;
    while (e.firstElementChild && !(parseFloat(getComputedStyle(e).borderBlockStartWidth) > 0 && getComputedStyle(e).borderBlockStartColor !== "rgba(0, 0, 0, 0)") && !["H2", "P"].includes(e.tagName)) e = [...e.children].find(thay) ?? e.firstElementChild;
    let dinh = e.getBoundingClientRect().top;
    if (["H2", "P"].includes(e.tagName)) {
      const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      while (w.nextNode() && !(w.currentNode.data.trim() && thay(w.currentNode.parentElement)));
      const r = document.createRange(); r.selectNodeContents(w.currentNode);
      const s = getComputedStyle(w.currentNode.parentElement), cv = document.createElement("canvas").getContext("2d");
      cv.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
      const m = cv.measureText("H");
      dinh = r.getClientRects()[0].top + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent;
    }
    if (Math.abs(dinh - a.top) > 3) ra.loi.push(`cột phụ lệch mép tờ ${(dinh - a.top).toFixed(1)}px: "${chu(e)}"`);
  }

  for (const b of document.querySelectorAll(".table-wrap > table")) {
    if (!thay(b)) continue;
    const cha = b.parentElement.parentElement, s = getComputedStyle(cha), r = cha.getBoundingClientRect(), t = b.getBoundingClientRect();
    ra.bang++;
    // Bảng rộng hơn màn hình cuộn ngang trong khung (có bảng mở sẵn ở cột mới nhất): chỉ đo khung.
    const cuon = b.parentElement.scrollWidth > b.parentElement.clientWidth + 1;
    const trai = (cuon ? b.parentElement.getBoundingClientRect().left + parseFloat(getComputedStyle(b.parentElement).paddingLeft) : t.left) - (r.left + parseFloat(s.paddingLeft) + parseFloat(s.borderLeftWidth));
    if (Math.abs(trai) > 1) ra.loi.push(`bảng lệch mép trái ${trai.toFixed(1)}px: "${chu(b)}"`);
    const o = b.querySelector("th, td");
    if (o && parseFloat(getComputedStyle(o).paddingLeft) > 0.5) ra.loi.push(`chữ đầu bảng thụt so với cột: "${chu(b)}"`);
  }

  const nut = [...document.querySelectorAll("main :is(.btn, .link-btn, .gy-mo > summary, select, input:not([type=checkbox], [type=radio], [type=hidden], [type=file]))")].filter(thay);
  for (let i = 0; i < nut.length; i++) for (let j = i + 1; j < Math.min(nut.length, i + 4); j++) {
    const khoi = nut[i].parentElement.closest("form, li, td, .row-actions, div");
    if (!khoi?.contains(nut[j])) continue;
    const [a, b] = [nut[i].getBoundingClientRect(), nut[j].getBoundingClientRect()];
    if (a.right > b.left + 1 && b.right > a.left + 1) continue;
    if (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) < 10) continue;
    ra.nut++;
    const lech = (a.top + a.bottom - b.top - b.bottom) / 2;
    if (Math.abs(lech) > 1.5) ra.loi.push(`nút cùng hàng lệch tâm ${lech.toFixed(1)}px: "${chu(nut[i])}" và "${chu(nut[j])}"`);
  }

  for (const d of document.querySelectorAll(".hang-gap-ds, nav, ul")) {
    const hang = [...d.children].map((c) => (c.matches("li") ? c.firstElementChild : c)).filter((c) => c?.matches(".hang-lk, .hang-gap") && thay(c));
    const co = hang.filter((c) => c.querySelector(":scope > .co-hinh-di, :scope > summary > .co-hinh-di"));
    if (hang.length > 1) ra.hang++;
    if (co.length && co.length < hang.length) ra.loi.push(`hàng có hình lẫn hàng không hình: "${chu(hang.find((c) => !co.includes(c)))}"`);
  }
  return ra;
};

const viec = readdirSync(soi).filter((f) => f.endsWith("_vi.html") && !f.startsWith("kc_")).flatMap((f) => [360, 1280].map((w) => [f, w]));
const tong = viec.length;
await Promise.all(Array.from({ length: 4 }, async () => {
  const trang = await trinhDuyet.newPage();
  for (let v = viec.shift(); v; v = viec.shift()) {
    await trang.setViewportSize({ width: v[1], height: 900 });
    await trang.goto(`file://${join(soi, v[0])}`);
    await trang.evaluate(() => document.fonts.ready);
    const r = await trang.evaluate(do_);
    for (const k of Object.keys(dem)) dem[k] += r[k];
    for (const l of r.loi) loi.add(`${v[0].replace("_vi.html", "")} ${v[1]}px: ${l}`);
  }
}));
await trinhDuyet.close();
console.log(`${tong} lượt trang: ${dem.cot} cặp cột, ${dem.bang} bảng, ${dem.nut} cặp nút, ${dem.hang} danh sách; ${loi.size} chỗ lệch`);
if (!dem.cot || !dem.bang || !dem.nut || !dem.hang) loi.add("không đo được đủ bốn loại");
if (loi.size) { console.error([...loi].sort().join("\n")); process.exit(1); }
