// TẠM (gỡ trước khi gộp): chụp từng khung lúc bấm EN trên trang thật (trước) và bản này (sau), in ảnh vào nhật ký để ghép phim so sánh.
import { chromium } from "playwright";
const CANH = [["truoc", "https://clubmatch-mauve.vercel.app", {}], ["sau", "http://localhost:3000", {}], ["giam", "http://localhost:3000", { reducedMotion: "reduce" }]];
const may = await chromium.launch();
for (const [ten, goc, them] of CANH) {
  const ctx = await may.newContext({ viewport: { width: 1120, height: 700 }, ...them });
  await ctx.addCookies([{ name: "cm_dong_y", value: `v1.pt0.t${Math.floor(Date.now() / 1000)}`, url: goc }]);
  const t = await ctx.newPage();
  await t.goto(`${goc}/demo`, { waitUntil: "load" });
  await t.waitForTimeout(2000);
  for (let i = 0; i < 2; i++) await t.locator(".demo-controls .btn-primary").click();
  await t.waitForTimeout(600);
  const cdp = await ctx.newCDPSession(t), anh = [];
  cdp.on("Page.screencastFrame", (f) => { anh.push([f.metadata.timestamp * 1000, f.data]); cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); });
  const h = await t.locator(".header-tools > .cd-rong .lang-switch a[lang=en]").boundingBox();
  await t.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 55, maxWidth: 800, maxHeight: 500 });
  await t.waitForTimeout(150);
  const bam = Date.now();
  await t.mouse.down(); await t.mouse.up();
  await t.waitForTimeout(1100);
  await cdp.send("Page.stopScreencast");
  console.log(`CANH ${ten} ${anh.length}`);
  anh.slice(0, 60).forEach(([ts, d], i) => { for (let k = 0; k < d.length; k += 8000) console.log(`KH ${ten} ${i} ${Math.round(ts - bam)} ${k / 8000} ${d.slice(k, k + 8000)}`); });
  await ctx.close();
}
await may.close();
