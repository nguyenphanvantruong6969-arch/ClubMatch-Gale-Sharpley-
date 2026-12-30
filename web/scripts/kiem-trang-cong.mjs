// SL1: mở mọi trang SAU ĐĂNG NHẬP trên `next start` thật với dữ liệu giả (scripts/cong/may_gia.mjs), rồi thử các chỗ từng hỏng.
//   npx next build && node scripts/kiem-trang-cong.mjs [--khong-trinh-duyet] [--anh <thư mục>]
// Vì sao cần: test dựng trang bằng React thường vẫn xanh khi một trang máy chủ nhận hàm `onClick`, còn Next thật thì đổ cả trang.
// 1. Đọc thẳng từng trang (không cần trình duyệt): máy chủ không được báo lỗi, chữ trên trang không được là mã thô.
// 2. Chromium ở 360, 1024 và 1280 px, hai ngôn ngữ: không tràn ngang (cả trang công khai, khách và người đã đăng nhập); thông báo, chuyển giai đoạn, phiếu đăng ký, nhập danh sách, nhật ký dùng được.
import { spawn } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { KY, TRUONG, moMayGia } from "./cong/may_gia.mjs";

const ts = process.argv.slice(2);
const anh = ts.includes("--anh") ? ts[ts.indexOf("--anh") + 1] : null;
const WEB = fileURLToPath(new URL("..", import.meta.url));
const CONG = 3100, GOC = `http://localhost:${CONG}`;
const vi = JSON.parse(readFileSync(join(WEB, "messages/vi.json"), "utf8"));
const en = JSON.parse(readFileSync(join(WEB, "messages/en.json"), "utf8"));
const loi = [];
const can = (dung, cau) => { if (!dung) loi.push(cau); console.log(`${dung ? "ổn   " : "TRƯỢT"} ${cau}`); };

/** Mã thô của câu chữ, vd. `hocKy.chiTiet.ketQuaChuyen`: tên nhóm trong messages rồi ít nhất một khoá con. */
const MA_THO = new RegExp(`(?<![\\w./@-])(?:${Object.keys(vi).join("|")})(?:\\.\\w+)+`, "g");
const maTho = (chu) => [...new Set(chu.match(MA_THO) ?? [])];

const may = await moMayGia();
const app = spawn(process.execPath, [join(WEB, "node_modules/next/dist/bin/next"), "start", "-p", String(CONG)], { cwd: WEB, env: { ...process.env, ...may.env } });
let nhatKy = "";
for (const o of [app.stdout, app.stderr]) o.on("data", (d) => { nhatKy += d; });
/** Lỗi mà Next ghi ra từ lần hỏi trước (dòng đầu của mỗi lỗi). */
const loiMayChu = () => { const ds = nhatKy.split("\n").filter((d) => d.includes("⨯")); nhatKy = ""; return ds.map((d) => d.slice(0, 160)); };

/** Mọi trang trong ba cổng, lấy từ cây thư mục nên trang thêm sau này cũng được kiểm. */
const CLB = "00000000-0000-4000-8000-000000000100";
const trangCua = (cong) => readdirSync(join(WEB, "src/app/[locale]", cong), { recursive: true })
  .filter((f) => f.endsWith("page.tsx"))
  .map((f) => `/${cong}/${f}`.replace(/\/page\.tsx$/, "").replace("[org]", TRUONG).replace("[term]", KY).replace(/\[\w+\]/g, CLB)).sort();
const TRANG = [["student", trangCua("s")], ["teacher", trangCua("t")], ["admin", trangCua("a")]].flatMap(([vai, ds]) => ["/thong-bao", ...ds].map((duong) => ({ vai, duong })));
const T = `/a/${TRUONG}/hoc-ky/${KY}`;
/** Trang công khai không có tham số, đọc từ bảng địa chỉ (src/i18n/routes.ts) để trang thêm sau này cũng được kiểm. */
const CONG_KHAI = [...readFileSync(join(WEB, "src/i18n/routes.ts"), "utf8").matchAll(/^ {2}"(\/[^"[]*)": (?:"([^"]+)"|\{ vi: "([^"]+)", en: "([^"]+)" \}),/gm)]
  .map(([, , chung, viet, anhNgu]) => ({ vi: chung ?? viet, en: `/en${chung ?? anhNgu}`.replace(/\/$/, "") }));
/**
 * Địa chỉ mà trang dừng lại sau mọi chuyển hướng, hỏi trước khi mở bằng trình duyệt. Trang đã gửi một phần rồi mới chuyển hướng
 * (vd. /super) thì Next chèn `meta refresh` và trình duyệt tự đi tiếp, cắt ngang lần mở hoặc lần đo đang chạy trên máy chậm.
 */
async function dichDen(duong, phien) {
  const headers = phien ? { cookie: `__Secure-neon-auth.session_token=${phien}` } : {};
  for (let i = 0; i < 5; i++) {
    const r = await fetch(GOC + duong, { redirect: "manual", headers });
    const toi = r.headers.get("location") ?? (await r.text()).match(/id="__next-page-redirect"[^>]*url=([^"]+)"/)?.[1]?.replaceAll("&amp;", "&");
    if (!toi) return duong;
    const u = new URL(toi, GOC);
    duong = u.pathname + u.search;
  }
  throw new Error(`chuyển hướng quá 5 lần: ${duong}`);
}
const theo = (lang, duong) => (lang === "vi" ? duong : `/en${duong === "/thong-bao" ? "/notifications" : duong}`);

async function docThang() {
  for (const lang of ["vi", "en"]) for (const phase of ["OPEN", "PUBLISHED"]) for (const { vai, duong } of TRANG) {
    const u = theo(lang, duong);
    const r = await fetch(GOC + u, { redirect: "manual", headers: { cookie: `__Secure-neon-auth.session_token=${vai}.${phase}` } });
    const chu = (await r.text()).replace(/<(script|style)\b.*?<\/\1>/gs, " ").replace(/<[^>]+>/g, " ");
    const sai = [...(r.status < 400 ? [] : [`mã ${r.status}`]), ...loiMayChu(), ...maTho(chu)];
    if (sai.length) can(false, `${vai} ${phase} ${u}: ${sai.join("; ")}`);
  }
  console.log(`đã đọc ${TRANG.length} trang × 2 giai đoạn × 2 ngôn ngữ`);
}

async function bangTrinhDuyet() {
  const { chromium } = await import("playwright");
  const td = await chromium.launch();
  if (anh) mkdirSync(anh, { recursive: true });
  try {
    await Promise.all([360, 1024, 1280].flatMap((rong) => ["vi", "en"].map(async (lang) => {
      const m = lang === "vi" ? vi : en;
      const ten = `${rong} ${lang}`;
      /** Mỗi người một phiên trình duyệt riêng, chưa trả lời bảng cookie. */
      const vao = async (phien, { traLoi = true } = {}) => {
        const ctx = await td.newContext({ viewport: { width: rong, height: rong < 500 ? 640 : 800 }, locale: lang === "vi" ? "vi-VN" : "en-GB" });
        if (phien) await ctx.addCookies([{ name: "__Secure-neon-auth.session_token", value: phien, domain: "localhost", path: "/", secure: true, httpOnly: true }]);
        const p = await ctx.newPage();
        /** Khung chờ đã mang sẵn tiêu đề thật, nên phải đợi khung chờ biến mất thì mới là trang có dữ liệu. */
        const mo = async (duong) => {
          await p.goto(GOC + theo(lang, duong), { waitUntil: "load" });
          await p.locator("h1").first().waitFor();
          await p.waitForFunction(() => !document.querySelector('main [class*="skel"]'), null, { timeout: 10000 })
            .catch(() => can(false, `[${ten}] ${duong}: khung chờ không biến mất`));
        };
        const chup = (t) => (anh ? p.screenshot({ path: join(anh, `${t}_${rong}_${lang}.png`) }) : null);
        if (traLoi) {
          await mo("/thong-bao");
          await p.getByRole("button", { name: m.ck.tuChoi }).click();
        }
        return { p, mo, chup, xong: () => ctx.close() };
      };
      const tran = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      /** Đầu trang hỏi phiên sau khi trang đã hiện: đo sớm hơn thì đầu trang còn ngắn và tràn ngang lọt lưới. */
      const coTaiKhoan = (p) => p.locator('.header-tools a[href$="/dang-xuat"], .header-tools a[href$="/sign-out"]').first().waitFor({ state: "attached" });
      const chuTrang = (p) => p.locator("main").innerText();

      // Thông báo chưa đọc: trang mở được và nút đánh dấu chạy.
      for (const vai of ["student", "teacher"]) {
        const n = await vao(`${vai}.OPEN`);
        await n.mo("/thong-bao");
        const nut = n.p.getByRole("button", { name: m.thongBao.docHet });
        const coNut = await nut.waitFor({ timeout: 8000 }).then(() => true, () => false);
        can(coNut, `[${ten}] ${vai}: trang Thông báo mở được khi còn tin chưa đọc`);
        await n.chup(`thong-bao-${vai}`);
        if (coNut) await Promise.all([n.p.waitForResponse((r) => r.request().method() === "POST"), nut.click()]);
        can(!maTho(await chuTrang(n.p)).length && !(await n.p.getByText(m.errors.trang.title).count()), `[${ten}] ${vai}: đánh dấu đã đọc không làm hỏng trang`);
        await n.xong();
      }

      const a = await vao("admin.SETUP");
      // Chuyển giai đoạn bằng chính nút trên trang.
      await a.mo(T);
      await a.p.locator('form:has(input[name="den"][value="PRECHECK"]) button').first().click();
      const cau = m.hocKy.chiTiet.ketQuaChuyen.replace("{giaiDoan}", m.hocKy.giaiDoanTrongCau.PRECHECK);
      can(await a.p.getByText(cau).first().waitFor({ timeout: 8000 }).then(() => true, () => false), `[${ten}] chuyển giai đoạn báo «${cau}»`);
      await a.chup("chuyen-giai-doan");
      // BT14 (DESIGN.md mục 7, luật 7): «111» và «444» rộng bằng nhau ở những chỗ có số, cả chữ thường lẫn chữ đậm.
      const lechSo = await a.p.evaluate(async () => {
        const kq = [];
        for (const lop of ["num", "seat-text", "rank-n", "figure-line"]) {
          const o = document.createElement("span");
          o.className = lop;
          o.style.cssText = "position:absolute;white-space:pre";
          document.querySelector("main").append(o);
          const cs = getComputedStyle(o);
          await document.fonts.load(`${cs.fontWeight} ${cs.fontSize} so-deu`, "14").catch(() => {});
          const [mot, bon] = ["111", "444"].map((chu) => { o.textContent = chu; return o.getBoundingClientRect().width; });
          if (Math.abs(mot - bon) > 0.5) kq.push(`.${lop}: 111 rộng ${mot.toFixed(1)}, 444 rộng ${bon.toFixed(1)}`);
          o.remove();
        }
        return kq;
      });
      can(lechSo.length === 0, `[${ten}] chữ số rộng bằng nhau${lechSo.length ? `: ${lechSo.join("; ")}` : ""}`);
      // Nhập danh sách: chọn tệp tên dài, trang không tràn.
      await a.mo(`/a/${TRUONG}/thanh-vien/nhap`);
      await a.p.locator("#tep").setInputFiles({ name: "danh_sach_hoc_sinh_khoi_10_11_12_nam_hoc_2026_2027_ban_cuoi.csv", mimeType: "text/csv", buffer: Buffer.from("email,ho_ten\nan@vidu.vn,Nguyễn An\n") });
      const o = await a.p.locator("#tep").evaluate((e) => Math.round(e.getBoundingClientRect().right));
      can(await tran(a.p) <= 0 && o <= rong, `[${ten}] nhập danh sách không tràn (ô tệp tới ${o}px)`);
      await a.chup("nhap-danh-sach");
      // Nhật ký: mở hết các dòng, không còn tên cột kỹ thuật.
      await a.mo(`/a/${TRUONG}/nhat-ky`);
      await a.p.locator(".hang-gap-than").first().waitFor({ state: "attached" });
      await a.p.evaluate(() => document.querySelectorAll("details.hang-gap").forEach((d) => { d.open = true; }));
      const cot = await a.p.locator(".hang-gap-than strong").allInnerTexts();
      can(cot.length > 10 && cot.every((c) => !/[a-z]_[a-z]/.test(c)), `[${ten}] nhật ký: ${cot.length} tên cột đọc được`);
      await a.chup("nhat-ky");
      await a.xong();

      // BT3: điều hướng quản trị. Màn rộng là thanh bên đứng yên; màn hẹp là cùng danh sách ấy trong menu; luôn thấy mình đang ở đâu.
      const d3 = await vao("admin.SETUP");
      const rongLon = rong >= 1152;
      for (const [duong, t] of [[`/a/${TRUONG}`, "bt3-qt-trang-chinh"], [T, "bt3-qt-hoc-ky"]]) {
        await d3.mo(duong);
        const ben = d3.p.locator(".khung-ben .muc-qt");
        can(await ben.isVisible() === rongLon && await tran(d3.p) <= 0, `[${ten}] ${duong}: thanh bên ${rongLon ? "hiện" : "ẩn"}, không tràn`);
        await d3.chup(t);
        if (!rongLon) {
          await d3.p.locator(".menu-btn").click();
          const trong = d3.p.locator("#site-menu .muc-qt");
          await trong.waitFor();
          can(await trong.locator('a[aria-current="page"]').count() === 1, `[${ten}] ${duong}: menu có đúng một mục đang xem`);
          await d3.chup(`${t}-menu`);
          await d3.p.keyboard.press("Escape");
        } else {
          can(await ben.locator('a[aria-current="page"]').count() === 1 && await d3.p.locator("main .tab-cong").first().isHidden().catch(() => true),
            `[${ten}] ${duong}: thanh bên có đúng một mục đang xem, không lặp thanh mục`);
          // LG14: gấp còn cột hình, phần nội dung rộng ra đúng bằng chỗ vừa nhả; mục đang xem và tên mục cho trình đọc màn hình còn nguyên.
          const nut = d3.p.locator(".ben-nut");
          const noi = () => d3.p.locator(".khung-noi").evaluate((e) => Math.round(e.getBoundingClientRect().width));
          const truoc = await noi();
          await nut.click();
          const sau = await noi();
          can(await nut.getAttribute("aria-expanded") === "false" && sau - truoc >= 150 && await tran(d3.p) <= 0
            && await ben.locator('a[aria-current="page"]').count() === 1 && await ben.locator("a").evaluateAll((a) => a.every((x) => x.textContent.trim() && x.getBoundingClientRect().width >= 44 && x.getBoundingClientRect().height >= 44)),
          `[${ten}] ${duong}: gấp thanh bên thì nội dung rộng thêm ${sau - truoc}px, mọi mục còn tên và đủ chỗ bấm`);
          await d3.chup(`${t}-gap`);
          await nut.click();
          can(await nut.getAttribute("aria-expanded") === "true" && await noi() === truoc, `[${ten}] ${duong}: mở lại thanh bên về đúng như cũ`);
        }
      }
      await d3.xong();

      // Phiếu đăng ký khi CHƯA trả lời bảng cookie.
      const s = await vao("student.OPEN", { traLoi: false });
      await s.mo(`/s/${TRUONG}`);
      await s.p.locator(".cookie-bar").waitFor();
      const tiep = s.p.locator(".action-bar .btn-primary");
      /** Nút không bị gì đè lên: điểm giữa nút phải thuộc về chính nút. */
      const thay = (l) => l.evaluate((e) => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); });
      const vi_tri = () => s.p.evaluate(() => { const h = (c) => document.querySelector(c)?.getBoundingClientRect(); return { bar: h(".action-bar"), ck: h(".cookie-bar"), cao: innerHeight }; });
      // Đo sớm, khi hiệu ứng vào trang (220 ms) còn chạy: thanh nút phải đứng đúng chỗ ngay từ đầu.
      await tiep.waitFor();
      await s.p.waitForTimeout(60);
      const v1 = await vi_tri();
      can(v1.bar.bottom <= v1.ck.top + 1 && v1.bar.top > v1.cao * 0.3 && await thay(tiep) && await thay(s.p.locator(".action-bar .link-btn")), `[${ten}] bảng cookie không che thanh nút (thanh ${Math.round(v1.bar.top)}–${Math.round(v1.bar.bottom)}, bảng từ ${Math.round(v1.ck.top)}, màn hình ${v1.cao})`);
      // Chưa chọn câu lạc bộ nào thì chưa đi tiếp được, và trang nói vì sao.
      const lyDo = s.p.locator("#can-chon");
      const conThieu = async (...buoi) => await lyDo.isVisible() && (await lyDo.innerText()).trim() === m.dangKy.chon.canChonBuoi.replace("{buoi}", buoi.join(", "));
      await tiep.click({ force: true });
      can(await tiep.getAttribute("aria-disabled") === "true" && await conThieu("Thứ Hai", "Thứ Sáu") && await s.p.getByRole("heading", { name: m.dangKy.chon.tieuDe }).count() === 1, `[${ten}] chưa chọn câu lạc bộ: nút Tiếp tục khoá, có lý do kèm tên các buổi`);
      await s.chup("dang-ky-cookie");
      // BT12: ở 360 × 640, sau khi trả lời bảng cookie, thấy tên và nút Chọn của câu lạc bộ đầu tiên mà không phải cuộn.
      // Cả thẻ (mô tả, số chỗ, Chi tiết) cao hơn phần còn lại của màn hình này nên không đặt làm mức.
      if (rong === 360) {
        const b = await vao("student.OPEN");
        await b.mo(`/s/${TRUONG}`);
        await b.p.waitForTimeout(400);
        const d = await b.p.evaluate(() => {
          const h = (s) => document.querySelector(s).getBoundingClientRect();
          return { dau: Math.round(h(".tile-item").top), ten: Math.round(h(".tile-item .tile-name").bottom), nut: Math.round(h(".tile-item .tile-state").bottom), het: Math.round(h(".tile-item").bottom), thanh: Math.round(h(".action-bar").top) };
        });
        console.log(`::notice title=the-dau ${lang}::thẻ ${d.dau} tới ${d.het}px, thanh nút từ ${d.thanh}px`);
        can(d.ten <= d.thanh && d.nut <= d.thanh, `[${ten}] câu lạc bộ đầu tiên: tên và nút Chọn thấy được (thẻ ${d.dau} tới ${d.het}px, thanh từ ${d.thanh}px)`);
        await b.chup("bt12-the-dau");
        await b.xong();
      }
      // LB4: bước chọn gồm mọi buổi, nên phải chọn đủ các buổi thì nút mới mở.
      const buoi = s.p.locator(".reg-buoi");
      await buoi.nth(0).locator("button.tile").first().click();
      can(await tiep.getAttribute("aria-disabled") === "true" && await conThieu("Thứ Sáu"), `[${ten}] mới chọn một buổi: nút vẫn khoá, chỉ nêu buổi còn thiếu`);
      await buoi.nth(1).locator("button.tile").first().click();
      can(await tiep.getAttribute("aria-disabled") === null && await lyDo.count() === 0, `[${ten}] chọn đủ các buổi thì nút mở`);
      await tiep.click();
      can(await s.p.getByRole("heading", { name: m.dangKy.xep.tieuDe }).count() === 1, `[${ten}] bấm Tiếp tục sang bước xếp thứ tự`);
      await s.p.getByRole("button", { name: m.ck.tuChoi }).click();
      await s.p.locator(".cookie-bar").waitFor({ state: "detached" });
      const v2 = await vi_tri();
      can(Math.abs(v2.bar.bottom - v2.cao) <= 1, `[${ten}] trả lời xong thì thanh nút về sát đáy`);
      await s.chup("dang-ky-xep");
      await s.xong();
      // BT9: phiếu đã nộp mà đổi thứ tự thì không còn báo đã nộp, nộp lại được tại chỗ, và rời trang thì bị hỏi.
      {
        const n = await vao("student.OPEN.danop");
        const hoi = [];
        n.p.on("dialog", (d) => { hoi.push(d.type()); void d.dismiss(); });
        await n.mo(`/s/${TRUONG}`);
        const dau = n.p.locator(".reg-top");
        const xong = n.p.locator(".reg-top .notice-ok");
        can(await xong.isVisible(), `[${ten}] phiếu đã nộp: có dòng báo đã nộp`);
        // LG11: phiếu đã nộp mở ra là thấy phiếu; sửa từ đó.
        await n.p.getByRole("button", { name: m.dangKy.xem.sua }).first().click();
        await n.p.locator(".action-bar .btn-primary").click();
        const xuong = n.p.locator(".rank-row .icon-btn:not(.rank-handle)").nth(1);
        const viTri = () => n.p.evaluate(() => [".reg-step h2", ".action-bar .btn-primary", ".action-bar > .link-btn"].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y + scrollY * (s === ".reg-step h2")), Math.round(r.width)].join(); }).join(" "));
        // Nút vừa bấm còn đang nảy về sau khi lún (phản hồi khi bấm): đo khi trang đã đứng yên.
        await n.p.mouse.move(0, 0);
        await n.p.waitForTimeout(500);
        const truoc = await viTri();
        await xuong.click();
        await n.p.waitForTimeout(400);
        await n.chup("bt9-doi-thu-tu");
        const sau = await viTri();
        can(await xong.count() === 0 && await dau.getByText(m.dangKy.chuaNopLai).first().isVisible(), `[${ten}] đổi thứ tự sau khi nộp: báo chưa gửi thay cho đã nộp`);
        can(truoc === sau && await tran(n.p) <= 0, `[${ten}] báo chưa gửi không đẩy tiêu đề hay nút (${truoc} → ${sau})`);
        const nopLai = n.p.locator(".action-bar").getByRole("button", { name: m.dangKy.nopLai });
        const coNut = await nopLai.count() === 1;
        can(coNut, `[${ten}] bước xếp thứ tự có nút Nộp lại`);
        if (coNut) {
          await nopLai.click();
          can(await n.p.locator(".action-bar .is-ok").waitFor({ timeout: 8000 }).then(() => true, () => false) && await xong.isVisible(), `[${ten}] nộp lại xong thì báo đã nộp`);
          await n.chup("bt9-nop-lai");
          await n.p.getByRole("button", { name: m.dangKy.xem.sua }).first().click();
          await n.p.locator(".action-bar .btn-primary").click();
          await xuong.click();
        }
        // Liên kết trong app: hỏi, chọn ở lại thì vẫn ở trang này.
        await n.p.locator('.reg a[href$="how-it-works"], .reg a[href$="cach-hoat-dong"]').first().click();
        await n.p.waitForTimeout(600);
        can(hoi.includes("confirm") && await n.p.locator(".rank-list").count() === 2, `[${ten}] chưa gửi mà bấm liên kết: hỏi lại và ở lại được`);
        // Đóng thẻ: trình duyệt hỏi (để cuối, vì trang không hỏi thì thẻ đóng luôn).
        await n.p.close({ runBeforeUnload: true });
        await new Promise((r) => setTimeout(r, 600));
        can(hoi.includes("beforeunload"), `[${ten}] chưa gửi mà đóng thẻ: trình duyệt hỏi lại`);
        await n.xong();
      }

      // BT1: trang xem trước có hình chủ đề; quản trị và giáo viên chọn được chủ đề.
      const chupDai = (n, t) => (anh ? n.p.screenshot({ path: join(anh, `${t}_${rong}_${lang}.png`), fullPage: true }) : null);
      const h = await vao("student.OPEN");
      await h.mo(`/s/${TRUONG}`);
      await h.p.locator("button.tile").first().click();
      // NH3: hàng đăng ký không còn hình; vòng chọn cùng cỡ, thẳng cột với tên; dòng phụ nằm ngay dưới tên; nút "i" thẳng cột.
      const the = await h.p.locator(".tile-item").evaluateAll((ds) => ds.map((e) => {
        const r = (s) => e.querySelector(s).getBoundingClientRect(), k = e.getBoundingClientRect(), a = r(".tile-state"), b = r(".tile-name"), c = r(".tile-i"), l = r(".tile-meta");
        return { rong: a.width, trai: a.left - k.left, ten: b.left - k.left, cach: b.left - a.right, phai: k.right - c.right, thoang: c.left - b.right, sat: l.top - b.bottom };
      }));
      const deu = (k) => Math.max(...the.map((x) => x[k])) - Math.min(...the.map((x) => x[k])) <= 1;
      can(the.length > 1 && the.every((x) => Math.abs(x.rong - 22) <= 1 && x.cach >= 8 && x.thoang >= 0 && x.sat >= 0 && x.sat <= 12) && ["trai", "ten", "phai"].every(deu), `[${ten}] hàng câu lạc bộ: ${the.length} vòng chọn cùng cỡ, thẳng cột với tên và nút chi tiết`);
      await chupDai(h, "bt1-the");
      await h.mo(`/s/${TRUONG}/cau-lac-bo`);
      can(await h.p.locator(".hinh-cd").count() === 6 && await tran(h.p) <= 0, `[${ten}] trang xem trước: đủ sáu hình, không tràn`);
      await chupDai(h, "bt1-xem-truoc");
      await h.xong();
      // BT1 + TD3: phần thử làm học sinh ở trang Chạy thử (khách, chưa đăng nhập) có hình, chọn thì đổi màu mà không ô nào nhảy.
      const k = await vao(null, { traLoi: false });
      await k.mo("/demo");
      await k.p.getByRole("button", { name: m.ck.tuChoi }).click();
      const doO = () => k.p.locator(".mp-chon button").evaluateAll((ds) => ds.map((e) => {
        const r = (s) => e.querySelector(s).getBoundingClientRect(), b = e.getBoundingClientRect(), a = r(".hinh-cd"), t = r(".mp-ten"), c = r(".mp-so");
        return { cao: Math.round(b.height), rong: Math.round(a.width), hinh: Math.round(a.left - b.left), ten: Math.round(t.left - b.left), so: Math.round(b.right - c.right), mau: getComputedStyle(e.querySelector(".hinh-cd")).color };
      }));
      const truoc = await doO();
      await k.p.locator(".mp-chon button").first().click();
      await k.p.locator('.mp-chon button[aria-pressed="true"]').waitFor();
      // Nút vừa bấm lún xuống 98% rồi nảy lại (phản hồi khi bấm): đo khi nó đã đứng yên.
      await k.p.mouse.move(0, 0);
      await k.p.waitForFunction(() => document.querySelector(".mp-chon").getAnimations({ subtree: true }).length === 0);
      const sau = await doO();
      const bo = (o) => JSON.stringify({ ...o, mau: 0 });
      can(truoc.length === 3 && truoc.every((o, i) => o.rong === 32 && o.ten > o.hinh + 32 && bo(o) === bo(truoc[0]) && bo(o) === bo(sau[i])) && sau[0].mau !== sau[1].mau && truoc[0].mau === sau[1].mau && await tran(k.p) <= 0,
        `[${ten}] trang Chạy thử, thử làm học sinh: ba hình thẳng cột, chọn chỉ đổi màu (${JSON.stringify(sau[0])})`);
      if (anh) await k.p.locator(".mp-hs").screenshot({ path: join(anh, `bt1-thu-hoc-sinh_${rong}_${lang}.png`) });
      await k.mo("/");
      // BT10: trên điện thoại, học sinh thấy lối vào bằng mã mà không phải cuộn.
      if (rong === 360) {
        await k.p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
        const day = await k.p.locator('.hero-actions a[href$="/vao"], .hero-actions a[href$="/en/enter"], .hero-actions a[href$="/en/vao"]').first().evaluate((e) => Math.round(e.getBoundingClientRect().bottom));
        can(day <= 640, `[${ten}] trang chủ: nút vào bằng mã nằm trong màn hình đầu (đáy ${day}px / 640px)`);
      }
      // BT4: chân trang chia cột, có dải đồi, không tràn ngang.
      can(await k.p.locator("footer .chan-muc").count() === 4 && await k.p.locator("footer .chan-canh").isVisible() && await tran(k.p) <= 0, `[${ten}] trang chủ: chân trang bốn cột và dải đồi, không tràn`);
      if (anh) await k.p.locator("footer").screenshot({ path: join(anh, `bt4-chan-trang_${rong}_${lang}.png`) });
      // BT7: cửa sổ thấp 1900 × 700, cả chân trang nằm trọn dưới thanh đầu trang.
      if (rong === 1280) {
        await k.p.setViewportSize({ width: 1900, height: 700 });
        const cao = (s) => k.p.locator(s).first().evaluate((e) => Math.round(e.getBoundingClientRect().height));
        const [dau, chan] = [await cao("header"), await cao("footer.site-footer")];
        console.log(`::notice title=chan-trang ${lang}::chân trang ${chan}px, đầu trang ${dau}px, cửa sổ 1900x700`);
        can(chan + dau <= 700, `[${lang}] cửa sổ 1900 × 700: chân trang ${chan}px cùng đầu trang ${dau}px nằm trọn`);
        await k.p.setViewportSize({ width: rong, height: 800 });
      }
      if (anh) await k.p.screenshot({ path: join(anh, `bt3-trang-chu-dau_${rong}_${lang}.png`) });
      await k.xong();
      const g = await vao("teacher.PRECHECK");
      await g.mo(`/t/${TRUONG}`);
      await g.p.evaluate(() => document.querySelectorAll("main details").forEach((d) => { d.open = true; }));
      const [soO, soForm] = [await g.p.locator('select[name="chu_de"]').count(), await g.p.locator('[name="buoi_thuong_lam"]').count()];
      can(soForm > 0 && soO === soForm && await tran(g.p) <= 0, `[${ten}] giáo viên: mỗi câu lạc bộ một ô chủ đề, không tràn`);
      await chupDai(g, "bt1-giao-vien");
      await g.xong();
      const q = await vao("admin.SETUP");
      await q.mo(T);
      const o6 = q.p.locator('select[name="chu_de"]');
      can((await o6.evaluateAll((ds) => ds.map((e) => e.value))).join() === "guitar,bong_ro,khoa_hoc,co_vua,nhiep_anh,tranh_bien", `[${ten}] quản trị: chủ đề đã lưu, và gợi ý theo tên cho hai câu lạc bộ chưa chọn`);
      const net = () => q.p.locator(".cd-luoi .hinh-cd path").nth(1).getAttribute("d");
      const cu = await net();
      await o6.first().selectOption("am_nhac");
      can(await net() !== cu && await tran(q.p) <= 0, `[${ten}] quản trị: đổi chủ đề thì hình đổi theo, không tràn`);
      await chupDai(q, "bt1-quan-tri");
      // BT17: tên rất dài và một từ dài không ngắt được vẫn hiện đủ, được cả bề ngang còn lại của thẻ, hình ngang dòng đầu.
      for (const ten2 of ["Câu lạc bộ Nghiên cứu khoa học liên môn và Sáng tạo kỹ thuật dành cho học sinh khối 10, 11 và 12", "Nghiêncứukhoahọcliênmônvàsángtạokỹthuậtdànhchohọcsinhkhốimười"]) {
        const do1 = await q.p.locator(".cd-the").first().evaluate((the, t) => {
          const l = the.querySelector("label"), cu = l.textContent; l.textContent = t;
          const k = the.getBoundingClientRect(), a = the.querySelector(".hinh-cd").getBoundingClientRect(), r = l.getBoundingClientRect(), cs = getComputedStyle(the);
          const ra = { thua: k.right - parseFloat(cs.paddingRight) - 1 - r.right, tran: l.scrollWidth - l.clientWidth, lech: Math.abs(a.top + a.height / 2 - (r.top + parseFloat(getComputedStyle(l).paddingTop) + parseFloat(getComputedStyle(l).lineHeight) / 2)) };
          l.textContent = cu; return ra;
        }, ten2);
        can(Math.abs(do1.thua) <= 1 && do1.tran <= 0 && do1.lech <= 3, `[${ten}] quản trị: tên dài được cả bề ngang thẻ, hình ngang dòng đầu (${JSON.stringify(do1)})`);
      }
      await q.p.getByRole("button", { name: m.hocKy.chuDe.luu }).click();
      can(await q.p.getByText(m.hocKy.chiTiet.daLuuChuDe).first().waitFor({ timeout: 8000 }).then(() => true, () => false), `[${ten}] quản trị: lưu chủ đề báo xong`);
      await q.xong();
      // BT18: hộp báo đứng đầu cột phụ (chỉ hiện khi máy thiếu cấu hình) có mép trên bằng mép trên thẻ chính.
      if (rong >= 1024) {
        const tv = await vao("admin.SETUP");
        await tv.mo(`/a/${TRUONG}/thanh-vien`);
        const lech = await tv.p.evaluate(() => {
          const h = document.querySelector(".hai-cot > .cot-phu > .notice:first-child"), c = document.querySelector(".hai-cot > .cot-chinh");
          return h && c ? Math.abs(h.getBoundingClientRect().top - c.getBoundingClientRect().top) : null;
        });
        can(lech === null || lech <= 1, `[${ten}] thành viên: hộp báo thẳng mép trên với thẻ chính (${lech === null ? "không có hộp" : lech})`);
        await tv.xong();
      }
      // Bản chạy thử công khai có một thanh nút dính đáy cùng kiểu (chỉ ở màn hẹp, sau bước đầu, khi hàng nút chính đã khuất).
      if (rong < 1024) {
        const d = await vao("student.OPEN", { traLoi: false });
        await d.mo("/demo");
        await d.p.locator(".cookie-bar").waitFor();
        if (rong === 360) {
          const day = await d.p.locator(".demo-controls .btn-primary").evaluate((e) => Math.round(e.getBoundingClientRect().bottom));
          can(day <= 640, `[${ten}] bản chạy thử: nút Bước tiếp theo nằm trong màn hình đầu (đáy ${day}px / 640px)`);
          await d.chup("bt11-demo-dau");
        }
        await d.p.getByRole("button", { name: m.demo.controls.step, exact: true }).first().click();
        let dock = null;
        for (let i = 0; i < 12 && !dock; i++) {
          dock = await d.p.evaluate(async (k) => {
            const chinh = document.querySelector(".demo-main").getBoundingClientRect();
            scrollTo({ top: scrollY + chinh.top + k * 150, behavior: "instant" });
            await new Promise((r) => setTimeout(r, 150));
            const t = document.querySelector(".demo-dock");
            const r = t.getBoundingClientRect(), c = document.querySelector(".cookie-bar").getBoundingClientRect();
            return getComputedStyle(t).visibility === "visible" && r.top < innerHeight ? { day: Math.round(r.bottom), bang: Math.round(c.top) } : null;
          }, i);
        }
        can(dock !== null && dock.day <= dock.bang + 1, `[${ten}] bản chạy thử: thanh nút tới ${dock?.day}, bảng cookie từ ${dock?.bang}`);
        await d.chup("demo");
        await d.xong();
      }

      // Trang công khai: khách và người đã đăng nhập (đầu trang dài hơn) đều không tràn ngang.
      for (const phien of [null, "student.REFUSED"]) {
        const n = await vao(phien, { traLoi: false });
        const ds = [];
        for (const x of CONG_KHAI) {
          await n.p.goto(GOC + await dichDen(x[lang], phien), { waitUntil: "load" });
          await n.p.locator("h1").first().waitFor();
          if (phien) await coTaiKhoan(n.p);
          const du = await tran(n.p);
          if (du > 0) ds.push(`${x[lang]} (+${du}px)`);
        }
        can(ds.length === 0, `[${ten}] ${phien ? "đã đăng nhập" : "khách"}: ${CONG_KHAI.length} trang công khai không tràn ngang${ds.length ? `: ${ds.join(", ")}` : ""}`);
        await n.xong();
      }

      // BT11: trang tiếng Việt không chừa dòng trống cho câu tiếng Anh dài hơn (VI và EN vẫn cùng vị trí: rút câu tiếng Anh).
      if (rong === 360 && lang === "vi") {
        const n = await vao(null, { traLoi: false });
        const ds = [];
        for (const r of [360, 500]) {
          await n.p.setViewportSize({ width: r, height: 800 });
          // Trang quyền riêng tư và trang nghiên cứu: lời pháp lý và lời của tác giả, chỉ đổi khi được duyệt riêng.
          for (const x of CONG_KHAI.filter((y) => !["/quyen-rieng-tu", "/nghien-cuu", "/dieu-khoan"].includes(y.vi))) {
            await n.p.goto(GOC + await dichDen(x.vi, null), { waitUntil: "load" });
            await n.p.locator("h1").first().waitFor();
            // Phần mô phỏng cả trường nạp sau (không dựng ở máy chủ): chờ nó hiện rồi mới đo, nếu không lượt đo lúc có lúc không thấy.
            await n.p.locator(".mp-cho").first().waitFor({ state: "detached", timeout: 8000 }).catch(() => {});
            await n.p.evaluate(() => document.fonts.ready);
            const du = await n.p.evaluate(() => [...document.querySelectorAll("main chu-n[data-en]")].flatMap((e) => {
              const chu = e.querySelector(":scope > chu-t");
              if (!chu || getComputedStyle(e).display !== "inline-grid" || !e.getClientRects().length) return [];
              const v = document.createRange();
              v.selectNodeContents(chu);
              const dong = [...v.getClientRects()].filter((o) => o.width > 0);
              if (!dong.length) return [];
              const cao = Math.max(...dong.map((o) => o.bottom)) - Math.min(...dong.map((o) => o.top));
              const mot = parseFloat(getComputedStyle(chu).lineHeight) || 24;
              return e.getBoundingClientRect().height - cao >= mot * 0.8 ? [e.getAttribute("data-en")] : [];
            }));
            ds.push(...du.map((c) => `${r}px ${x.vi}: ${c}`));
          }
        }
        can(ds.length === 0, `trang công khai tiếng Việt không có dòng trống chừa cho tiếng Anh (360 và 500px)${ds.length ? `:\n  ${ds.join("\n  ")}` : ""}`);
        await n.xong();
      }

      // SP2 lô B: đơn đăng ký trường kiểm trước rồi mới gửi (B1, B2, B3, B7), giá trị dài nhất được phép.
      for (const [r, c] of rong < 500 ? [[360, 740]] : [[1280, 800], [1024, 700]]) {
        const d = await vao("student.REFUSED");
        await d.p.setViewportSize({ width: r, height: c });
        await d.mo("/register-school");
        const nhan = `[${r}x${c} ${lang}] đăng ký trường`;
        if (r === 1280) {
          const mep = await d.p.evaluate(() => {
            const h = (s) => document.querySelector(s).getBoundingClientRect();
            const bao = h(".don-truong > .bao-don"), to = h(".don-truong > .cot-chinh");
            const chu = ["main h1", ".bao-don p", ".don-truong legend h2", "label[for=ten]"].map((s) => h(s).left);
            return { hop: Math.max(Math.abs(bao.left - to.left), Math.abs(bao.right - to.right)), chu: Math.max(...chu) - Math.min(...chu) };
          });
          can(mep.hop <= 1 && mep.chu <= 1, `${nhan}: ô lý do thẳng mép tờ biểu mẫu (hộp lệch ${mep.hop}px, chữ lệch ${mep.chu}px)`);
        }
        let gui = 0;
        d.p.on("request", (q) => { if (q.method() === "POST" && q.headers()["next-action"]) gui++; });
        const dai = { ten: "Trường ".padEnd(200, "Mẫu "), slug: "a".repeat(63), tinh: "T".repeat(80), so_hs: "20000", chuc_vu: "C".repeat(80), ghi_chu: "G".repeat(1000) };
        const dien = async (gia) => { for (const [k, v] of Object.entries(gia)) await d.p.locator(`[name="${k}"]`).fill(v); };
        await dien(dai);
        const kiem = d.p.getByRole("button", { name: m.dangKyTruong.gui.kiemTra });
        await kiem.dblclick();
        const gom = d.p.locator(".gui-don-nut");
        await gom.waitFor();
        await d.p.waitForTimeout(500);
        can(gui === 0, `${nhan}: bấm đúp "Kiểm tra đơn" không gửi (${gui} lần)`);
        const thay = await gom.locator("button").evaluateAll((ds) => ds.every((e) => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight && e.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); }));
        can(thay, `${nhan}: cả hai nút của bước hai nằm trong màn hình`);
        // Chỉ xét thân trang: ở 1024px thanh đầu trang đã đăng nhập tự nó tràn trên mọi trang (việc riêng, không thuộc SP2).
        const loRa = await d.p.locator("main *").evaluateAll((ds) => ds.filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1).length);
        can(loRa === 0 && (r === 1024 || await tran(d.p) <= 0), `${nhan}: không tràn ngang`);
        await d.chup(`dang-ky-truong-kiem-${r}`);
        // Máy chủ báo trùng đường dẫn: chữ đã gõ còn nguyên.
        const vua = { ten: "THPT Mẫu", slug: "thpt-mau", tinh: "Hà Nội", so_hs: "800", chuc_vu: "Phó hiệu trưởng", ghi_chu: "thpt-vidu.edu.vn" };
        await dien(vua);
        await d.p.locator('[name="tinh"]').press("Enter");
        await gom.waitFor();
        can(gui === 0, `${nhan}: phím Enter chỉ mở bước kiểm tra`);
        await d.p.waitForTimeout(600);
        await gom.locator('button[type="submit"]').click();
        await d.p.locator("#slug-loi").waitFor({ timeout: 8000 }).catch(() => {});
        const con = await d.p.evaluate((ks) => Object.fromEntries(ks.map((k) => [k, document.querySelector(`[name="${k}"]`).value])), Object.keys(vua));
        can(gui === 1 && await d.p.locator("#slug-loi").count() === 1 && JSON.stringify(con) === JSON.stringify(vua), `${nhan}: máy chủ báo lỗi thì giữ đủ sáu ô`);
        await d.p.waitForTimeout(800);
        const trongMan = await d.p.locator("#slug-loi").evaluate((e) => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; });
        can(trongMan, `${nhan}: câu lỗi của máy chủ nằm trong màn hình`);
        await d.chup(`dang-ky-truong-loi-${r}`);
        await d.xong();
      }

      // Mọi trang trong cổng: không tràn ngang.
      for (const vai of ["student", "teacher", "admin"]) {
        const n = await vao(`${vai}.OPEN`);
        const ds = [];
        for (const x of TRANG.filter((y) => y.vai === vai)) {
          await n.mo(x.duong);
          await coTaiKhoan(n.p);
          const du = await tran(n.p);
          if (du > 0) ds.push(`${x.duong} (+${du}px)`);
        }
        can(ds.length === 0, `[${ten}] ${vai}: không trang nào tràn ngang${ds.length ? `: ${ds.join(", ")}` : ""}`);
        await n.xong();
      }
    })));
  } finally {
    await td.close();
  }
  const ds = loiMayChu();
  can(ds.length === 0, `máy chủ không báo lỗi trong lúc bấm thử${ds.length ? `: ${ds.join("; ")}` : ""}`);
}

try {
  for (let i = 0; i < 100 && !(await fetch(`${GOC}/robots.txt`).then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 200));
  await docThang();
  if (!ts.includes("--khong-trinh-duyet")) await bangTrinhDuyet();
} finally {
  app.kill();
  may.dong();
}
console.log(`\nLời gọi chưa có dữ liệu giả (trang nhận rỗng): ${[...may.thieu].sort().join(", ")}`);
if (loi.length) {
  console.error(`\n${loi.length} lỗi:\n${loi.join("\n")}`);
  process.exit(1);
}
