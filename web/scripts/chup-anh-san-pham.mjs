// TD2: ảnh sản phẩm cho trang đầu. Chụp chính các màn hình thật (dựng bằng dữ liệu MÔ PHỎNG của scripts/soi), đặt vào khung máy vẽ.
//   npx next build && npx vitest run --config scripts/soi/vitest.config.ts && node scripts/chup-anh-san-pham.mjs
import { existsSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { sangTiengAnh } from "./anh_du_lieu_en.mjs";

const goc = fileURLToPath(new URL("..", import.meta.url));
const ANH = [
  { ten: "hs-xem", canh: "kq_xep", may: "dt", cuon: true },
  { ten: "hs-chon", canh: "dk_chon", may: "dt" },
  { ten: "hs-thu", canh: "hs_thu_thach", may: "dt" },
  { ten: "truong-xep", canh: "a_pb_allocated", may: "mt" },
  { ten: "truong-phieu", canh: "a_td_open", may: "dt" },
  { ten: "gv-diem-danh", canh: "dd_hom_nay", may: "dt" },
  { ten: "gv-clb", canh: "c_home_chay", may: "dt" },
  { ten: "gv-ds", canh: "c_ds_lop", may: "dt" },
  { ten: "ph-con", canh: "ph_con", may: "dt" },
];
/** Khung nhìn chụp, và bề rộng khung máy trong ảnh ra (px CSS, chụp ở 2x). */
const MAY = { dt: { rong: 390, cao: 780, ra: 300 }, mt: { rong: 1100, cao: 690, ra: 560 } };

const khung = (may, anh, ra, ti) =>
  may === "dt"
    ? `<div id="m" style="width:${ra}px;box-sizing:border-box;padding:9px;background:#201d1b;border-radius:46px;position:relative;box-shadow:inset 0 0 0 2px #6e6560">
        <div style="border-radius:38px;overflow:hidden;background:#f6eee9;padding-top:30px"><img style="display:block;width:100%" src="${anh}"></div>
        <div style="position:absolute;top:17px;left:50%;translate:-50%;width:84px;height:22px;border-radius:11px;background:#201d1b"></div></div>`
    : `<div id="m" style="width:${ra}px">
        <div style="margin:0 30px;padding:10px;background:#201d1b;border-radius:14px 14px 0 0;box-shadow:inset 0 0 0 2px #6e6560"><img style="display:block;width:100%;aspect-ratio:${ti};border-radius:3px" src="${anh}"></div>
        <div style="height:14px;background:linear-gradient(#d8d2ce,#a8a09b);border-radius:2px 2px 14px 14px;position:relative">
          <div style="position:absolute;left:50%;translate:-50%;width:90px;height:6px;background:#8f8782;border-radius:0 0 8px 8px"></div></div></div>`;

const san = "/opt/pw-browsers/chromium";
const trinh = await chromium.launch(existsSync(san) ? { executablePath: san } : {});
for (const { ten, canh, may, cuon } of ANH)
  for (const l of ["vi", "en"]) {
    const { rong, cao, ra } = MAY[may];
    const t = await trinh.newPage({ viewport: { width: rong, height: cao }, deviceScaleFactor: 2 });
    await t.goto(pathToFileURL(`${goc}/scripts/soi/out/${canh}_${l}.html`).href, { waitUntil: "load" });
    await t.evaluate(() => document.fonts.ready);
    // CSS của màn hình nằm trong .next: build lại mà chưa dựng lại scripts/soi/out thì trang mất kiểu, ảnh hỏng.
    if (await t.evaluate(() => getComputedStyle(document.body).backgroundColor === "rgba(0, 0, 0, 0)")) throw new Error(`${canh}_${l}: thiếu CSS, hãy dựng lại scripts/soi/out sau lần build mới nhất`);
    // TD3 (Truong: «every info including the club name should be in English»): dữ liệu mẫu cũng đổi sang tiếng Anh ở bản EN.
    if (l === "en") await t.evaluate(sangTiengAnh.ham, sangTiengAnh.bang);
    // Màn kết quả: cuộn tới buổi đã có chỗ, để ảnh cho thấy câu lạc bộ cùng lý do.
    if (cuon) {
      const toi = await t.evaluate(() => {
        const h = [...document.querySelectorAll("h2")].filter((x) => x.parentElement.querySelector(".chip-ok")).at(-1);
        document.body.style.paddingBottom = "100vh";
        window.scrollTo({ top: h.getBoundingClientRect().top + scrollY - 16, behavior: "instant" });
        return scrollY;
      });
      if (toi < 100) throw new Error(`${canh}_${l}: không cuộn tới được kết quả đã có chỗ`);
    }
    if (l === "en") {
      const con = await t.evaluate(sangTiengAnh.conSot);
      if (con.length) throw new Error(`${canh}_en: còn chữ Việt trong khung chụp: ${JSON.stringify(con)}`);
    }
    const man = `data:image/png;base64,${(await t.screenshot()).toString("base64")}`;
    await t.setViewportSize({ width: ra, height: 900 });
    await t.setContent(`<body style="margin:0;background:transparent">${khung(may, man, ra, `${rong}/${cao}`)}</body>`);
    const png = await t.locator("#m").screenshot({ omitBackground: true });
    writeFileSync(`${goc}/public/anh-${ten}-${l}.png`, png); // chỉ png và không thư mục con: av1b2_bao_mat.test.ts giữ danh sách này
    console.log(`${ten}-${l}.png ${png.readUInt32BE(16)}x${png.readUInt32BE(20)} ${Math.round(png.length / 1024)} KB`);
    await t.close();
  }
await trinh.close();
