// GV1: chụp các tệp HTML của trang.render.ts ở 360 và 1280 px, sáng và đêm; báo tràn ngang. Cần Playwright (cài sẵn toàn cục cũng được).
import { createRequire } from "node:module";
import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const ra = resolve(process.argv[2] ?? "scripts/gv1/out");
const trinhDuyet = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const f of readdirSync(ra).filter((x) => x.endsWith(".html")).sort()) {
  for (const rong of [360, 1280]) {
    for (const che of ["light", "dark"]) {
      const trang = await trinhDuyet.newPage({ viewport: { width: rong, height: 800 } });
      await trang.goto(`file://${join(ra, f)}`);
      await trang.addStyleTag({ content: "*,*::before,*::after{transition:none!important}" }); // đổi giao diện không để chụp giữa hiệu ứng
      await trang.evaluate(async (c) => { document.documentElement.dataset.theme = c; await document.fonts.ready; }, che);
      const tran = await trang.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (tran > 0) console.log(`TRÀN NGANG ${tran}px: ${f} ${rong} ${che}`);
      await trang.screenshot({ path: join(ra, f.replace(".html", `_${rong}_${che}.png`)), fullPage: true });
      await trang.close();
    }
  }
}
await trinhDuyet.close();
console.log("xong", ra);
