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
      const lyDo = s.p.getByText(m.dangKy.chon.canChon);
      await tiep.click({ force: true });
      can(await tiep.getAttribute("aria-disabled") === "true" && await lyDo.isVisible() && await s.p.getByRole("heading", { name: m.dangKy.chon.tieuDe }).count() === 1, `[${ten}] chưa chọn câu lạc bộ: nút Tiếp tục khoá, có lý do`);
      await s.chup("dang-ky-cookie");
      await s.p.locator("button.tile").first().click();
      can(await tiep.getAttribute("aria-disabled") === null && await lyDo.count() === 0, `[${ten}] chọn một câu lạc bộ thì nút mở`);
      await tiep.click();
      can(await s.p.getByRole("heading", { name: m.dangKy.xep.tieuDe }).count() === 1, `[${ten}] bấm Tiếp tục sang bước xếp thứ tự`);
      await s.p.getByRole("button", { name: m.ck.tuChoi }).click();
      await s.p.locator(".cookie-bar").waitFor({ state: "detached" });
      const v2 = await vi_tri();
      can(Math.abs(v2.bar.bottom - v2.cao) <= 1, `[${ten}] trả lời xong thì thanh nút về sát đáy`);
      await s.chup("dang-ky-xep");
      await s.xong();
      // Bản chạy thử công khai có một thanh nút dính đáy cùng kiểu (chỉ ở màn hẹp, sau bước đầu, khi hàng nút chính đã khuất).
      if (rong < 1024) {
        const d = await vao("student.OPEN", { traLoi: false });
        await d.mo("/demo");
        await d.p.locator(".cookie-bar").waitFor();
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
