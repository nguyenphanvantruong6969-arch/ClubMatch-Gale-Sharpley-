import { chromium } from "playwright";
const b = await chromium.launch(); 
for (const colorScheme of ["light","dark"]) for (const u of ["/", "/demo", "/hoi-dap", "/dang-nhap"]) {
  const c = await b.newContext({ colorScheme }); const p = await c.newPage();
  let b1 = "nạp";
  p.on("console", m => ["error","warning"].includes(m.type()) && console.log("KQ", colorScheme, u, b1, m.type(), m.text().slice(0,400), m.location().url));
  p.on("pageerror", e => console.log("KQ", colorScheme, u, b1, "pageerror", String(e).slice(0,400)));
  await p.goto("https://clubmatch-mauve.vercel.app"+u); await p.waitForTimeout(1500);
  b1="EN"; await p.click("a[hreflang=en], a:text-is('EN')"); await p.waitForTimeout(1500);
  b1="VI"; await p.click("a[hreflang=vi], a:text-is('VI')"); await p.waitForTimeout(6000);
  console.log("KQ xong", colorScheme, u, p.url()); await c.close();
}
await b.close();
