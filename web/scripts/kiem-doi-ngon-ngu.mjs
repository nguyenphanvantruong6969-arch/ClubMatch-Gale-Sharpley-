// NN1: bấm VI / EN bằng Chromium thật trên bản đã build và soát rằng trang chỉ thay chữ, không dựng lại (DESIGN.md mục 7).
//   node scripts/kiem-doi-ngon-ngu.mjs http://localhost:3000
// Mỗi trang công khai ở 1280 và 360 px: phần tử giữ nguyên, phần đang đọc đứng yên, đầu trang không xê dịch, chữ giống hệt khi mở thẳng
// địa chỉ tiếng Anh. Rồi các việc đang làm dở: chạy thử, ô đang nhập, menu đang mở, nút Quay lại, bấm qua lại nhanh, lần sau vào lại.
import { chromium } from "playwright";

const goc = process.argv[2] ?? "http://localhost:3000";
const TRANG = ["/", "/cach-hoat-dong", "/demo", "/nghien-cuu", "/hoi-dap", "/quyen-rieng-tu", "/dieu-khoan", "/lien-he", "/dang-nhap", "/vao"];
const CO = [{ ten: "1280", viewport: { width: 1280, height: 800 } }, { ten: "360", viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }];
/** Phần đang đọc được phép lệch tối đa chừng này (px). */
const LECH = 2;

const may = await chromium.launch();
const loi = [];
const dung = (dk, chu) => { if (!dk) loi.push(chu); console.log(`${dk ? "ổn   " : "TRƯỢT"} ${chu}`); };
const mo = async (co, them = {}) => {
  const ctx = await may.newContext({ viewport: co.viewport, hasTouch: co.hasTouch, isMobile: co.isMobile, ...them });
  // Đã trả lời bảng cookie (từ chối đo lường), để bảng không che nút ở cuối trang.
  await ctx.addCookies([{ name: "cm_dong_y", value: `v1.pt0.t${Math.floor(Date.now() / 1000)}`, url: goc }]);
  const t = await ctx.newPage();
  t.on("console", (m) => { if (/Content Security Policy|Refused to|Hydration|hydrat/i.test(m.text())) loi.push(`${co.ten} ${t.url()}: ${m.text().slice(0, 200)}`); });
  t.on("pageerror", (e) => loi.push(`${co.ten} ${t.url()}: ${String(e).slice(0, 200)}`));
  return { ctx, t };
};
const vao = async (t, duong) => { await t.goto(goc + duong, { waitUntil: "load" }); await t.waitForFunction(() => Object.keys(document.querySelector(".lang-switch a")).some((k) => k.startsWith("__reactProps")) && !document.querySelector("template[id^='B:']")); }; // hết khung chờ mới đọc trang
const nut = async (t, l) => {
  const dau = t.locator(`.header-tools > .cd-rong .lang-switch a[lang=${l}]`);
  if (await dau.isVisible()) return dau;
  if (!(await t.evaluate(() => document.querySelector("#site-menu").matches(":popover-open")))) await t.locator(".menu-btn").click();
  return t.locator(`#site-menu .lang-switch a[lang=${l}]`);
};
// Bấm bằng chuột ở đúng chỗ nút đang nằm, như tay người. `locator.click()` tự cuộn trước khi bấm, và nút nằm trong đầu trang dính
// (vùng scroll-padding) nên bị coi là khuất: trang bị công cụ kéo đi nửa màn hình trước cả khi bấm.
const bam = async (t, o) => { const h = await o.boundingBox(); await t.mouse.click(h.x + h.width / 2, h.y + h.height / 2); };
const doi = async (t, l) => { await bam(t, await nut(t, l)); await t.waitForFunction((x) => document.documentElement.lang === x, l, { timeout: 10_000 }); };
const chu = (t) => t.evaluate(() => document.querySelector("main").innerText.replace(/\s+/g, " "));

async function motTrang(co, duong) {
  const { ctx, t } = await mo(co);
  await vao(t, duong);
  await nut(t, "en"); // màn hẹp: mở menu trước khi đo
  await t.evaluate(() => {
    window.scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * 0.5, behavior: "instant" });
  });
  await t.waitForTimeout(700); // hiệu ứng vào trang đã xong
  await t.evaluate(() => {
    const chinh = document.querySelector("main");
    const day = document.querySelector(".site-header").getBoundingClientRect().bottom;
    window.__tat = [...document.querySelectorAll("body *")].filter((e) => !e.closest("script, next-route-announcer, .turnstile-box, body > div[hidden]"));
    window.__neo = [];
    for (let y = day + 4; y < innerHeight && !window.__neo.length; y += 16) {
      const e = document.elementsFromPoint(innerWidth / 2, y).find((x) => chinh.contains(x) && x !== chinh);
      if (e && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) window.__neo = [e, e.getBoundingClientRect().top];
    }
    window.__dau = [...document.querySelectorAll(".site-header .wrap > *, .site-header .nav-link, .header-tools > *")].map((e) => [e, e.getBoundingClientRect().left, e.getBoundingClientRect().width]);
  });
  const cuon = await t.evaluate(() => scrollY);
  const luc = Date.now();
  await doi(t, "en");
  const ms = Date.now() - luc;
  await t.waitForTimeout(150);
  const sau = await t.evaluate(() => ({
    con: window.__tat.filter((e) => e.isConnected).length, tong: window.__tat.length,
    lech: window.__neo.length ? window.__neo[0].getBoundingClientRect().top - window.__neo[1] : 0,
    y: scrollY,
    sat: scrollY < 1 || scrollY + innerHeight >= document.documentElement.scrollHeight - 1,
    dau: window.__dau.filter(([e, x, w]) => Math.abs(e.getBoundingClientRect().left - x) > 0.5 || Math.abs(e.getBoundingClientRect().width - w) > 0.5).map(([e]) => e.className || e.tagName),
    menu: document.querySelector("#site-menu").matches(":popover-open"),
  }));
  const chuSau = await chu(t);
  const moi = await mo(co);
  await vao(moi.t, new URL(t.url()).pathname);
  // TD3: hình cả trường ở trang Chạy thử chỉ dựng trên trình duyệt; chờ nó hiện rồi mới so chữ.
  await moi.t.locator(".mp-cho").first().waitFor({ state: "detached", timeout: 8000 }).catch(() => {});
  await moi.t.waitForTimeout(200);
  const ten = `${co.ten} ${duong} sang ${new URL(t.url()).pathname}`;
  // Bản minh hoạ tự chạy ở trang chủ tự thay vài phần tử theo giờ.
  dung(sau.con >= sau.tong * (duong === "/" ? 0.9 : 1), `${ten}: giữ ${sau.con}/${sau.tong} phần tử, ${ms} ms`);
  dung(sau.sat || Math.abs(sau.lech) <= LECH, `${ten}: phần đang đọc lệch ${sau.lech.toFixed(1)} px, cuộn ${Math.round(cuon)} sang ${Math.round(sau.y)}${sau.sat ? " (sát mép trang)" : ""}`);
  dung(sau.dau.length === 0, `${ten}: đầu trang đứng yên ${sau.dau.join(", ")}`);
  if (co.ten === "360") dung(sau.menu, `${ten}: menu còn mở`);
  // Trang chủ có bản minh hoạ tự chạy nên chữ thay đổi theo giờ: không so.
  if (duong !== "/") {
    const chuMoi = await chu(moi.t), k = [...chuMoi].findIndex((c, i) => c !== chuSau[i]);
    dung(chuSau === chuMoi, `${ten}: chữ giống khi mở thẳng địa chỉ tiếng Anh${chuSau === chuMoi ? "" : ` «${chuSau.slice(Math.max(0, k - 30), k + 60)}» / «${chuMoi.slice(Math.max(0, k - 30), k + 60)}»`}`);
  }
  await Promise.all([ctx.close(), moi.ctx.close()]);
}

async function dangLamDo(co) {
  const { ctx, t } = await mo(co);
  await vao(t, "/demo");
  for (let i = 0; i < 3; i++) await t.locator(".demo-controls .btn-primary").click();
  await t.locator(".demo-speed select").selectOption("fast");
  await t.locator(".demo-edit summary").click();
  await t.locator(".demo-edit").evaluate((e) => { window.__edit = e; });
  await doi(t, "en");
  dung(/^Step 3 /.test(await t.locator(".demo-side .demo-progress").innerText()) && (await t.locator(".demo-controls .btn-primary").innerText()) === "Next step", `${co.ten} chạy thử: còn ở bước 3, chữ đã là tiếng Anh`);
  dung((await t.locator(".demo-speed select").inputValue()) === "fast" && (await t.locator(".demo-edit").evaluate((e) => e.open && e === window.__edit)), `${co.ten} chạy thử: tốc độ và phần đang mở còn nguyên`);

  await vao(t, "/en/sign-in");
  await t.locator("#email").fill("ten.dang.go@truong.example");
  await doi(t, "vi");
  dung((await t.locator("#email").inputValue()) === "ten.dang.go@truong.example" && t.url().endsWith("/dang-nhap"), `${co.ten} đăng nhập: email đang gõ còn nguyên`);

  await vao(t, "/hoi-dap");
  await t.locator(".faq-item summary").nth(2).click();
  await doi(t, "en");
  dung(await t.locator(".faq-item").nth(2).evaluate((e) => e.open), `${co.ten} hỏi đáp: câu đang mở vẫn mở`);
  await ctx.close();
}

async function lichSuVaGhiNho(co) {
  const { ctx, t } = await mo(co);
  await vao(t, "/hoi-dap");
  await t.locator("footer a[href='/lien-he']").click();
  await t.waitForURL("**/lien-he");
  const dai = await t.evaluate(() => history.length);
  await doi(t, "en");
  dung((await t.evaluate(() => history.length)) === dai && t.url().endsWith("/en/contact"), `${co.ten} đổi ngôn ngữ không thêm bước vào lịch sử`);
  await t.goBack();
  await t.waitForURL("**/en/faq");
  await t.waitForFunction(() => document.querySelector("h1")?.textContent === "FAQ" && document.documentElement.lang === "en");
  dung((await t.locator("footer a[href$='/privacy']").innerText()) === "Privacy", `${co.ten} Quay lại: trang trước cũng hiện tiếng Anh, từ đầu tới chân trang`);

  const o = await nut(t, "vi");
  const o2 = t.locator(`${co.ten === "360" ? "#site-menu" : ".header-tools > .cd-rong"} .lang-switch a[lang=en]`);
  for (const x of [o, o2, o, o2, o]) await bam(t, x);
  await t.waitForFunction(() => document.documentElement.lang === "vi" && document.querySelector("h1").textContent === "Hỏi đáp");
  await t.waitForTimeout(800);
  dung((await t.evaluate(() => document.documentElement.lang)) === "vi" && t.url().endsWith("/hoi-dap"), `${co.ten} bấm qua lại nhanh: dừng ở ngôn ngữ bấm cuối`);

  await doi(t, "en");
  const lan2 = await ctx.newPage();
  await lan2.goto(`${goc}/cach-hoat-dong?x=1`);
  dung(lan2.url() === `${goc}/en/how-it-works?x=1`, `${co.ten} lần sau vào: đúng ngôn ngữ đã chọn (${lan2.url()})`);
  // Lần sau vào là lúc service worker đã gửi thay yêu cầu mở trang; trình duyệt không có nó cũng phải ra cùng một kết quả.
  dung(await lan2.evaluate(() => Boolean(navigator.serviceWorker?.controller)), `${co.ten} lần sau vào: đã có service worker như người dùng thật`);
  const khong = await mo(co, { serviceWorkers: "block" });
  await khong.ctx.addCookies([{ name: "cm_ngon_ngu", value: "en", url: goc }]);
  await khong.t.goto(`${goc}/cach-hoat-dong?x=1`);
  dung(khong.t.url() === `${goc}/en/how-it-works?x=1`, `${co.ten} lần sau vào, không có service worker: đúng ngôn ngữ đã chọn (${khong.t.url()})`);
  await khong.ctx.close();
  // Mở thẻ mới từ nút VI: địa chỉ là ý muốn của người dùng, không bị đưa về EN.
  const [the] = await Promise.all([ctx.waitForEvent("page"), (await nut(t, "vi")).click({ modifiers: ["Control"] })]);
  await the.waitForLoadState();
  dung(the.url() === `${goc}/hoi-dap` && (await the.evaluate(() => document.documentElement.lang)) === "vi", `${co.ten} mở thẻ mới từ nút VI: giữ tiếng Việt (${the.url()})`);
  const la = await mo(co);
  await la.t.goto(`${goc}/cach-hoat-dong`);
  dung(la.t.url() === `${goc}/cach-hoat-dong`, `${co.ten} người chưa chọn: liên kết mở đúng ngôn ngữ của nó`);
  await Promise.all([ctx.close(), la.ctx.close()]);
}

try {
  for (const co of CO) {
    const viec = [...TRANG.map((d) => () => motTrang(co, d)), () => dangLamDo(co), () => lichSuVaGhiNho(co)];
    // Ba việc một lúc cho nhanh; mỗi việc có trình duyệt riêng nên không ảnh hưởng nhau.
    await Promise.all([0, 1, 2].map(async () => { for (let v = viec.shift(); v; v = viec.shift()) await v().catch((e) => loi.push(`${co.ten}: ${String(e).slice(0, 400)}`)); }));
  }
} finally {
  await may.close();
}
if (loi.length) {
  console.error(`\n${loi.length} lỗi:\n${loi.join("\n")}`);
  process.exit(1);
}
console.log("Đổi ngôn ngữ chỉ thay chữ trên mọi trang đã thử.");
