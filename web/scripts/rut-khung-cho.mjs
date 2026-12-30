// SK1 (Truong, 2026-12-29): "skeleton nên đồng bộ với các nội dung sẽ được load, nếu không nó sẽ không mượt mà".
// Rút hình khung chờ từ chính trang thật (dữ liệu giả của scripts/soi): cùng thẻ, cùng lớp CSS, chữ chỉ còn độ dài. Nhờ vậy hàng, cột và khoảng cách
// của khung chờ do CSS của trang quyết định, ở mọi bề rộng. Đổi giao diện một trang thì chạy lại (so-khung-cho.mjs trong CI báo khi lệch):
//   npx next build && npx vitest run --config scripts/soi/vitest.config.ts && node scripts/rut-khung-cho.mjs
// Ngữ pháp một hình (đọc bởi src/lib/giao_dien/hinh_khung.ts): thẻ.lớp.lớp{style}'số chữ'~rộngxcao(con+con)*lần ('số chữ!' là chữ một dòng) ; `@` là thanh mục thật.
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import { moCanh, trinhDuyet } from "./soi/khung_cho_chung.mjs";

const goc = resolve(process.argv[2] ?? "scripts/soi/out");
/** Phần chỉ có ở vài người đọc hoặc hé lộ kết quả: không đưa vào khung chờ. */
const BO = {
  "*": ".visually-hidden, .chi-in, script, style, link, template, dialog, [popover]",
};
/** Hình viết tay. Trang kết quả: mọi kết quả cùng một hình, không có lý do, danh sách chờ hay nhãn trạng thái (khung chờ không được hé lộ kết quả). */
const TAY = {
  // Trang này hiện ngay phần đầu rồi tính tới một phút: khung chờ vẽ đúng phần hiện ngay đó.
  "a/hoc-ky/*/goi-y-chi-tieu": `div.wrap.page.portal(a.crumb'28'+div.page-head(h1'16')+div.gy(p'95'+div.skel(div.skel-line.is-title)+div.skel(div.skel-line.skel-card*3)))`,
  "s/ket-qua": `div.wrap.page.portal(a.crumb'22'+div.page-head(h1'19')+div.hai-cot(div.cot-chinh(section.section(h2'8'+figure.result-block.ket-qua-the(h3.result-club'16'+p'44'+p.muted'38'))*2)+div.cot-phu(div.hang-gap-ds(details.hang-gap(summary(span'18'))*4)+div.hang-gap-ds.no-print(a.hang-lk(span'16')*4))))`,
};

function danhDau({ bo, cao }) {
  const tinhAn = (e) => { const s = getComputedStyle(e); return s.position === "absolute" && e.getBoundingClientRect().width <= 2; };
  const dem = (e) => e.getBoundingClientRect().top < cao;
  for (const e of document.querySelectorAll("main .wrap *")) if (!e.closest(bo) && e.checkVisibility({ visibilityProperty: false }) && dem(e)) e.dataset.kc = "1";
  // Chữ nằm gọn một dòng ở màn hẹp nhất thì vạch cũng không được xuống dòng.
  if (innerWidth < 500) for (const e of document.querySelectorAll("main .wrap [data-kc]")) {
    if (tinhAn(e)) continue; // chỉ hiện ở màn rộng: độ dài chữ lấy ở màn rộng
    const v = document.createRange(); v.selectNodeContents(e);
    const dong = Math.round(Math.max(v.getBoundingClientRect().height, ...[...e.children].filter((c) => c.localName === "chu-n").map((c) => c.getBoundingClientRect().height)) / parseFloat(getComputedStyle(e).lineHeight));
    if (e.textContent.trim() && dong <= 1) e.dataset.mot = "1";
    else if (dong <= 12) Object.assign(e.dataset, { dong, rong: e.clientWidth });
  }
}

function rut() {
  const CHU = "thong bao truong hoc sinh tham gia cau lac bo ";
  const but = document.createElement("canvas").getContext("2d");
  const tinh = (e) => getComputedStyle(e);
  const HOP = "input, select, textarea, svg, img, canvas, meter, progress, .seat-bar, .o-ngay";
  const RIENG = `.btn, button, summary, label, chu-c, ${HOP}`;
  const px = (n) => Math.round(n / 4) / 4; // rem, bội của 4px
  const co = (e) => e.dataset.kc === "1";
  /** Bề rộng chữ (px) của một nút chữ hoặc ô hai ngôn ngữ: lấy bản dài hơn. */
  const rongChu = (n, f) => {
    but.font = f;
    const r = (s) => but.measureText(s.replace(/\s+/g, " ")).width;
    if (n.nodeType === 3) return n.textContent.trim() ? r(n.textContent) : 0;
    if (n.localName === "chu-n") { const kia = n.dataset.en ?? n.dataset.vi; const day = n.querySelector(":scope > chu-t")?.textContent ?? ""; const b = n.querySelector(":scope > chu-b")?.textContent; return Math.max(r(day), r(kia ?? b ?? "")); }
    if (!n.matches || n.matches("chu-b, chu-c, .visually-hidden, svg, script")) return 0;
    return [...n.childNodes].reduce((t, c) => t + rongChu(c, f), 0);
  };
  const soChu = (ds, e) => {
    const s = tinh(e), f = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const rong = ds.reduce((t, n) => t + rongChu(n, f), 0);
    but.font = f;
    // Nhiều dòng: vạch phải ra đúng số dòng thật ở màn hẹp (chữ giả ngắt dòng khác chữ thật).
    const mot = but.measureText(CHU).width / CHU.length, tran = ds.length === e.childNodes.length && e.dataset.dong && Number(e.dataset.rong) ? (e.dataset.dong - 0.35) * 0.93 * (e.dataset.rong / mot) : Infinity;
    const san = tran < Infinity && e.dataset.dong <= 4 && e.localName === "p" ? Math.min((e.dataset.dong - 0.8) * (e.dataset.rong / mot), (rong / mot) * 1.15) : 0;
    return rong ? Math.max(1, Math.round(Math.min(Math.max(rong / mot, san), tran))) : 0;
  };
  const trongDong = (n) => n.nodeType === 3 || (n.nodeType === 1 && (/^(chu-n|chu-t|br)$/.test(n.localName) || (/^inline$/.test(tinh(n).display) && !n.matches(RIENG) && ![...n.querySelectorAll("*")].some((x) => x.matches(RIENG) || !/^(inline|contents|none|inline-grid)$/.test(tinh(x).display)))));
  /** Lớp của phần tử, và kiểu ghi thẳng trên thẻ khi nó quyết định bố cục. */
  const kieu = (e) => { const k = (e.getAttribute("style") ?? "").replace(/\s*([:;])\s*/g, "$1").replace(/;$/, ""); return /^(display|margin|grid|flex|gap|max|min|inline-size)/.test(k) ? `{${k}}` : ""; };
  const ten = (e) => e.localName + [...e.classList].map((c) => `.${c}`).join("") + (e.matches(HOP) ? "" : kieu(e));

  function ve(e) {
    if (e.matches("nav.portal-tabs.tab-cong")) return "@";
    if (e.matches(HOP)) {
      const r = e.getBoundingClientRect(), cha = e.parentElement.getBoundingClientRect();
      const the = e.localName === "svg" || e.matches(".seat-bar") ? ten(e) : ["span", ...e.classList].join(".");
      if (e.matches("[type=checkbox], [type=radio]")) return `${the}.kc-cham~${px(r.width)}x${px(r.height)}`;
      return `${the}.kc-hop~${r.width >= cha.width * 0.97 && !e.closest(".form-row") ? "" : px(r.width)}x${Math.max(0.25, px(r.height))}`;
    }
    let ra = ten(e);
    const con = [...e.childNodes].filter((n) => n.nodeType === 3 || (n.nodeType === 1 && (co(n) || n.localName.startsWith("chu-"))));
    const xet = e.localName === "details" ? con.filter((n) => n.localName === "summary" || e.open) : con;
    if (xet.every(trongDong) && !xet.some((n) => n.localName === "br")) { const n = soChu(xet, e); return ra + (n ? `"${n}${e.dataset.mot ? "!" : ""}"` : ""); }
    // Chữ đứng cạnh khối: gom từng đoạn chữ liền nhau thành một vạch.
    const nhom = [];
    let chu = [];
    const xa = () => { const n = soChu(chu, e); if (n) nhom.push({ hinh: `"${n}"` }); chu = []; };
    for (const n of xet) { if (n.localName === "chu-c") continue; if (n.localName === "br") { xa(); nhom.push({ hinh: "br" }); } else if (trongDong(n)) chu.push(n); else { xa(); nhom.push({ e: n, loai: ten(n), cao: n.getBoundingClientRect().height, hinh: ve(n) }); } }
    xa();
    const gon = [];
    for (let i = 0; i < nhom.length; ) {
      let j = i + 1;
      while (j < nhom.length && nhom[i].e?.matches("li, tr, details") && nhom[j].loai === nhom[i].loai) j++;
      const day = nhom.slice(i, j), xep = [...day].sort((a, b) => a.cao - b.cao), giua = xep[xep.length >> 1];
      if (day.length >= (day[0].e?.matches("details") ? 5 : 3) && xep.at(-1).cao <= giua.cao * 2.2) gon.push(`${giua.hinh}*${day.length}`);
      else for (const x of day) { const c = gon.at(-1); const m = c && /^(.*?)(?:\*(\d+))?$/s.exec(c); if (m && m[1] === x.hinh && x.e) gon[gon.length - 1] = `${m[1]}*${Number(m[2] ?? 1) + 1}`; else gon.push(x.hinh); }
      i = j;
    }
    return ra + (gon.length ? `(${gon.join("+")})` : "");
  }
  const w = document.querySelector("main .wrap");
  return ve(w);
}

const may = await chromium.launch(trinhDuyet());
const viec = JSON.parse(readFileSync(join(goc, "khung_cho.json"), "utf8"));
const ra = {};
await Promise.all(Array.from({ length: 4 }, async () => {
  const p = await may.newPage({ reducedMotion: "reduce" });
  for (let v = viec.shift(); v; v = viec.shift()) {
    const [khoa, , that] = v, bo = [BO["*"], BO[khoa]].filter(Boolean).join(", ");
    await moCanh(p, goc, that);
    for (const [width, cao] of [[360, 760], [1280, 860]]) { await p.setViewportSize({ width, height: 800 }); await p.evaluate(danhDau, { bo, cao }); }
    ra[khoa] = await p.evaluate(rut);
  }
}));
await may.close();
Object.assign(ra, TAY);
const khoa = Object.keys(ra).sort();
writeFileSync(resolve("src/lib/giao_dien/hinh_trang.ts"), `/** SK1: TỆP SINH TỰ ĐỘNG bởi scripts/rut-khung-cho.mjs, không sửa tay. Hình khung chờ của từng trang, rút từ trang thật. Ngữ pháp: hinh_khung.ts. */
export const HINH_TRANG: Record<string, string> = {
${khoa.map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(ra[k]).replace(/\\"/g, "'").replace(/^"|"$/g, "`")},`).join("\n")}
};
`);
console.log(`${khoa.length} hình, ${khoa.reduce((n, k) => n + ra[k].length, 0)} ký tự`);
