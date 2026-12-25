/* eslint-disable @typescript-eslint/no-require-imports -- tập lệnh CommonJS chạy tay */
// GL4: mở mọi trang theo từng vai trên máy thử (chay.sh), ghi mã HTTP, lỗi trình duyệt, tràn ngang, tên bỏ trống.
//   node web/scripts/gl4/quet.cjs <thư mục phiên> <tệp cấu hình JSON> [rộng...]
// Cấu hình: { "vai": { "<tên tệp phiên>": ["/duong", ...] } }. Phiên là storageState của Playwright trong <thư mục phiên>.
const { chromium } = require("playwright");
const fs = require("fs");
const [thu, cauHinh, ...rongs] = process.argv.slice(2);
const GOC = "https://clubmatch.gl4.test";
const { vai } = JSON.parse(fs.readFileSync(cauHinh, "utf8"));
const BO = /SSL certificate error|unknown error occurred when fetching the script/; // service worker không chạy với chứng chỉ tự ký

(async () => {
  const co = fs.existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {};
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { ...co, proxy: { server: process.env.HTTPS_PROXY, bypass: ".gl4.test" } } : co);
  let tong = 0;
  const sai = [];
  for (const rong of rongs.length ? rongs.map(Number) : [360, 1280]) {
    for (const [ai, ds] of Object.entries(vai)) {
      const tep = `${thu}/${ai}.json`;
      const ctx = await b.newContext({ viewport: { width: rong, height: 800 }, ignoreHTTPSErrors: true, locale: "vi-VN", ...(fs.existsSync(tep) ? { storageState: tep } : {}) });
      const p = await ctx.newPage();
      let loi = [];
      p.on("response", (r) => { if (r.status() >= 500 || (r.status() === 404 && r.request().resourceType() !== "document")) loi.push(`${r.status()} ${r.url().replace(GOC, "")}`); });
      p.on("pageerror", (e) => loi.push(`pageerror ${e.message.slice(0, 150)}`));
      p.on("console", (m) => { if (m.type() === "error" && !BO.test(m.text())) loi.push(`console ${m.text().slice(0, 150)} ${(m.location().url || "").replace(GOC, "")}`); });
      for (const d of ds) {
        loi = [];
        tong++;
        const r = await p.goto(GOC + d, { waitUntil: "load", timeout: 30000 }).catch((e) => ({ status: () => e.message.slice(0, 80) }));
        await p.waitForLoadState("networkidle", { timeout: 2500 }).catch(() => {});
        await p.waitForFunction(() => !document.querySelector('main [class*="skel"]'), null, { timeout: 8000 }).catch(() => loi.push("khung chờ không biến mất"));
        const x = await p.evaluate(() => ({
          h1: document.querySelector("h1")?.innerText ?? "",
          tran: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          chu: document.querySelector("main")?.innerText ?? "",
        }));
        if (x.tran > 0) loi.push(`tràn ngang ${x.tran}px`);
        if (/chưa có tên|has no name/i.test(x.chu)) loi.push("tên bỏ trống");
        const den = p.url().replace(GOC, "");
        console.log(`${rong} ${ai} ${d} -> ${r.status()}${den !== d ? ` (${den})` : ""} «${x.h1.replace(/\s+/g, " ").slice(0, 50)}»${loi.length ? " !! " + [...new Set(loi)].join(" ; ") : ""}`);
        if (loi.length || r.status() >= 500) sai.push(`${rong} ${ai} ${d}`);
      }
      await ctx.close();
    }
  }
  await b.close();
  console.log(`\nđã mở ${tong} lượt trang, ${sai.length} lượt có ghi chú`);
})();
