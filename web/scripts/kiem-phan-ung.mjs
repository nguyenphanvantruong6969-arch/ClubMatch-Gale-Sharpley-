// PX28: bấm thử từng loại nút bằng Chromium thật và đo thời gian tới khung hình đầu tiên có thay đổi (DESIGN.md mục 8, luật L1: dưới 100 ms).
//   node scripts/kiem-phan-ung.mjs [http://localhost:3000] [--soi scripts/soi/out]
// 1. Trang công khai thật với MỌI script bị chặn (như lúc trang chưa tải xong), rồi lại lần nữa khi script đã chạy và CPU chậm 4 lần.
// 2. Mọi trang trong cổng dựng sẵn bằng dữ liệu giả (`scripts/soi`), không có script nào.
// Mỗi loại nút (thẻ + lớp) bấm ba lần, lấy số giữa. Trượt khi có loại không đổi gì hoặc quá 100 ms.
import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const ts = process.argv.slice(2);
const goc = ts.find((t) => t.startsWith("http"));
const soi = ts.includes("--soi") ? resolve(ts[ts.indexOf("--soi") + 1]) : null;
const TRAN = 100;
const TRANG = ["/", "/how-it-works", "/for-schools", "/for-students", "/security", "/faq", "/demo", "/sign-in", "/join", "/register-school", "/contact"];
const BAM_DUOC = 'a[href], button, summary, [role="option"], label:has(input:is([type="checkbox"], [type="radio"], [type="file"]))';

const may = process.env.CHROMIUM ?? (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
const trinhDuyet = await chromium.launch(may ? { executablePath: may, args: ["--no-sandbox"] } : {});
const loi = [];
const bang = [];

/** Đánh số mỗi loại nút một đại diện đang thấy được; trả danh sách loại. */
const chonDaiDien = (boChon) => {
  const thay = new Set();
  let n = 0;
  for (const e of document.querySelectorAll(boChon)) {
    if (!e.checkVisibility({ visibilityProperty: true }) || e.matches(":disabled, [aria-disabled=true]") || e.closest("[inert], .visually-hidden")) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) continue;
    const loai = `${e.tagName.toLowerCase()}${[...e.classList].map((c) => `.${c}`).join("")}${e.getAttribute("aria-pressed") === "true" ? "[đang chọn]" : ""}` + (e.classList.length ? "" : ` trong .${e.closest("[class]:not(a):not(button)")?.classList[0] ?? "body"}`);
    if (thay.has(loai)) continue;
    thay.add(loai);
    e.dataset.kpu = String(n++);
  }
  return [...thay];
};

/** Gắn máy đo: từ `pointerdown` tới khung hình đầu tiên mà nền, màu chữ hoặc hình dáng khác lúc nghỉ. */
const ganDo = (i) => {
  const e = document.querySelector(`[data-kpu="${i}"]`);
  const kieu = () => { const c = getComputedStyle(e); return [c.backgroundColor, c.backgroundImage, c.color, c.transform].join("|"); };
  const nghi = kieu();
  window.__kpu = null;
  // Không để cú bấm chuyển trang hay gửi biểu mẫu: chỉ đo phản ứng.
  window.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); }, { capture: true, once: true });
  window.addEventListener("pointerdown", (ev) => {
    const dau = ev.timeStamp;
    const xem = () => {
      const ms = performance.now() - dau;
      if (kieu() !== nghi) window.__kpu = ms;
      else if (ms < 400) requestAnimationFrame(xem);
      else window.__kpu = -1;
    };
    requestAnimationFrame(xem);
  }, { capture: true, once: true });
};

async function bamMotLoai(trang, i) {
  const o = trang.locator(`[data-kpu="${i}"]`);
  await o.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" })); // trang có cuộn mượt: phải nhảy thẳng tới, nếu không điểm bấm còn đang trôi
  // Điểm nằm trên chính nút đó (không phải nút con, không bị thanh cố định che).
  const diem = await o.evaluate((e) => {
    for (const r of e.getClientRects()) {
      for (const [fx, fy] of [[0.5, 0.5], [0.15, 0.5], [0.85, 0.5], [0.5, 0.15], [0.05, 0.9]]) {
        const [x, y] = [r.left + r.width * fx, r.top + r.height * fy];
        const d = document.elementFromPoint(x, y);
        if (d && e.contains(d) && !(d.closest("a[href], button, summary") && d.closest("a[href], button, summary") !== e && e.contains(d.closest("a[href], button, summary")))) {
          const [kx, ky] = [Math.max(0, r.left), Math.max(0, r.top)];
          return { x, y, khung: { x: kx, y: ky, width: Math.max(1, Math.min(innerWidth, r.right) - kx), height: Math.max(1, Math.min(innerHeight, r.bottom) - ky) } };
        }
      }
    }
    return null;
  });
  if (!diem) return null;
  await trang.mouse.move(diem.x, diem.y);
  await trang.waitForTimeout(220); // cho kiểu rê chuột xong hẳn, để chỉ còn phản ứng của cú bấm
  // Ảnh quanh điểm bấm, trước và trong lúc giữ: bắt cả trường hợp lớp phủ có đổi nhưng bị một khối con đặc màu che mất.
  const clip = diem.khung;
  const truoc = await trang.screenshot({ clip });
  await trang.evaluate(ganDo, i);
  await trang.mouse.down();
  await trang.waitForFunction(() => window.__kpu !== null, null, { timeout: 5000 });
  let ms = await trang.evaluate(() => window.__kpu);
  if ((await trang.screenshot({ clip })).equals(truoc)) ms = -1;
  // Nhả ở ngoài nút để không kích hoạt gì.
  await trang.mouse.move(0, 0);
  await trang.mouse.up();
  await trang.waitForTimeout(170);
  return ms;
}

async function soatTrang(trang, ten, daXem) {
  const loai = await trang.evaluate(chonDaiDien, BAM_DUOC);
  for (let i = 0; i < loai.length; i++) {
    if (daXem.has(loai[i])) continue;
    const dau = await bamMotLoai(trang, i);
    if (dau === null) continue; // bị che ở trang này, để trang khác đo
    daXem.add(loai[i]);
    const lan = [dau, await bamMotLoai(trang, i), await bamMotLoai(trang, i)].map((x) => (x === null || x < 0 ? Infinity : x)).sort((a, b) => a - b);
    const giua = lan[1];
    bang.push([giua, ten, loai[i]]);
    if (giua === Infinity) loi.push(`${ten}: ${loai[i]} không đổi gì khi bấm`);
    else if (giua > TRAN) loi.push(`${ten}: ${loai[i]} mất ${Math.round(giua)} ms`);
  }
}

async function congKhai(chanScript, reduced) {
  const ctx = await trinhDuyet.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: reduced ? "reduce" : "no-preference" });
  if (chanScript) await ctx.route("**/*", (r) => (r.request().resourceType() === "script" ? r.abort() : r.continue()));
  const daXem = new Set();
  const trang = await ctx.newPage();
  if (!chanScript) await (await ctx.newCDPSession(trang)).send("Emulation.setCPUThrottlingRate", { rate: 4 });
  for (const p of TRANG) {
    await trang.goto(goc + p, { waitUntil: "load" });
    if (!chanScript) await trang.waitForTimeout(800);
    await soatTrang(trang, `${p} (${chanScript ? "chưa có script" : "CPU chậm 4 lần"}${reduced ? ", giảm chuyển động" : ""})`, daXem);
  }
  await ctx.close();
}

async function trongCong(toi) {
  const ctx = await trinhDuyet.newContext({ viewport: { width: 390, height: 800 } });
  const daXem = new Set();
  const trang = await ctx.newPage();
  for (const tep of readdirSync(soi).filter((x) => x.endsWith("_vi.html")).sort()) {
    await trang.goto(`file://${join(soi, tep)}`);
    if (toi) await trang.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
    await soatTrang(trang, `${tep.replace(".html", "")}${toi ? " (đêm)" : ""}`, daXem);
  }
  await ctx.close();
}

try {
  const viec = [];
  if (goc) viec.push(congKhai(true, false), congKhai(true, true));
  if (soi) viec.push(trongCong(false), trongCong(true));
  await Promise.all(viec);
  if (goc) await congKhai(false, false); // chạy riêng để số đo không lẫn việc khác
} finally {
  await trinhDuyet.close();
}
if (bang.length === 0) loi.push("không đo được loại nút nào");
bang.sort((a, b) => b[0] - a[0]);
for (const [ms, ten, loai] of bang.slice(0, 12)) console.log(`${ms === Infinity ? "không đổi" : `${ms.toFixed(1)} ms`}  ${loai}  ${ten}`);
const co = bang.map(([m]) => m).filter(Number.isFinite);
console.log(`${bang.length} loại nút, số giữa ${co[co.length >> 1]?.toFixed(1)} ms, chậm nhất ${co[0]?.toFixed(1)} ms`);
if (loi.length) { console.error(loi.join("\n")); process.exit(1); }
