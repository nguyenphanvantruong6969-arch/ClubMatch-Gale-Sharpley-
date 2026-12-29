// LB4: từ trang đầu của mỗi cổng, làm việc nào cũng tối đa 4 lần bấm. Đếm trên trang thật dựng bằng dữ liệu giả:
//   npx vitest run --config scripts/soi/vitest.config.ts && node scripts/kiem-lan-bam.mjs --soi scripts/soi/out [--bang]
// Một lần bấm = một liên kết, một hàng gấp phải mở, một nút, một ô chọn tệp. Gõ chữ, đánh dấu ô và chọn trong danh sách là nội dung, không đếm.
// Không tính thanh bên và menu, vì trên điện thoại chúng tốn thêm một lần bấm (đếm theo trường hợp dài hơn).
// Phiếu đăng ký chạy bằng script trong trang nên có test riêng: tests/lb4_toi_da_bon_lan_bam.test.ts.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";

export const TOI_DA = 4;
const doi = (ten) => { const i = process.argv.indexOf(ten); return i < 0 ? null : process.argv[i + 1]; };
const RA = doi("--soi") ?? "scripts/soi/out";

/** Cảnh soi (tên tệp) -> trạng thái trang: đường dẫn, kèm tên tham số nếu trang đổi theo tham số. */
const HK = "/a/O/hoc-ky/*";
const CANH = {
  "/a/O": ["a_chu_open", "a_chu_publish", "a_chu_rong", "a_chu_luu"],
  "/a/O/hoc-ky": ["a_ds", "a_ds_rong"],
  [HK]: ["a_hk_setup_rong", "a_hk_precheck", "a_hk_open", "a_hk_demand", "a_hk_publish"],
  [`${HK}/phan-bo`]: ["a_pb_closed_rong", "a_pb_demand", "a_pb_allocated", "a_pb_publish"],
  [`${HK}/tien-do`]: ["a_td_open"],
  [`${HK}/lich`]: ["a_lich", "nn_ten_dai"],
  [`${HK}/bien-ban`]: ["b_bb"], [`${HK}/bao-cao`]: ["b_bc"], [`${HK}/cong-bang`]: ["b_cb"], [`${HK}/goi-y-chi-tieu`]: ["b_gy"],
  [`${HK}/danh-sach-cho`]: ["b_cho"], [`${HK}/khieu-nai`]: ["b_kn"], [`${HK}/tinh-hinh-clb`]: ["b_th"],
  [`${HK}/doi-cho`]: ["b_doi"], [`${HK}/doi-cho?q`]: ["b_doi_tim"], [`${HK}/doi-cho?hs`]: ["b_doi_em"], [`${HK}/doi-cho?don`]: ["b_doi_don"],
  [`${HK}/vong-2`]: ["b_v2_chua_mo", "b_v2_mo", "b_v2_xem_truoc"], [`${HK}/vong-2?pv`]: ["b_dc_chua_mo", "b_dc_xem_truoc"],
  [`${HK}/danh-sach`]: ["c_a_ds"], [`${HK}/danh-sach?kieu`]: ["c_a_ds"], [`${HK}/phieu`]: ["c_a_phieu"],
  [`${HK}/diem-danh`]: ["c_a_dd"], [`${HK}/diem-danh/*`]: ["dd_quan_tri"], [`${HK}/diem-danh/*?ngay`]: ["dd_quan_tri"],
  [`${HK}/thong-bao-clb`]: ["c_a_tb_ds"], [`${HK}/thong-bao-clb/*`]: ["c_a_tb_clb"], [`${HK}/ho-so-clb/*`]: ["c_a_hoso"],
  [`${HK}/su-kien`]: ["c_a_sk_ds"], [`${HK}/su-kien/*`]: ["c_a_sk_dexuat", "c_a_sk_tongket"],
  "/a/O/thanh-vien": ["b_tv_day_du", "b_tv_trong"], "/a/O/thanh-vien/nhap": ["b_tv_nhap"], "/a/O/nhat-ky": ["b_nhat_ky"],
  "/a/O/thoa-thuan-du-lieu": ["b_thoa_thuan"], "/a/O/xoa-du-lieu": ["b_xoa"], "/a/O/passkey": ["pk_truong"],

  "/t/O": ["c_home_chay", "c_home_thietlap", "c_home_nhucau"],
  "/t/O/diem-danh": ["c_dd_ds"], "/t/O/diem-danh/*": ["dd_hom_nay", "dd_6_buoi_mo_lich_su"], "/t/O/diem-danh/*?ngay": ["dd_30_em", "dd_ngay_toi", "dd_da_nghi"],
  "/t/O/thu-thach": ["c_tt_ds"], "/t/O/thu-thach/*": ["c_tt_soan", "c_tt_tao", "c_tt_media"], "/t/O/thu-thach/*/cham": ["c_tt_cham"],
  "/t/O/thu-thach/*/ket-qua": ["c_tt_kq", "c_tt_kq_media"], "/t/O/thu-thach/*/xem-thu": ["c_tt_xem"],
  "/t/O/danh-sach": ["c_ds_clb"], "/t/O/danh-sach?hk": ["c_ds_clb"], "/t/O/danh-sach?kieu": ["c_ds_lop"], "/t/O/phieu": ["c_phieu"], "/t/O/lop": ["c_lop"],
  "/t/O/thong-bao-clb": ["c_tb_ds"], "/t/O/thong-bao-clb/*": ["c_tb_clb"], "/t/O/ho-so-clb/*": ["c_hoso"],
  "/t/O/su-kien": ["c_sk_ds"], "/t/O/su-kien/*": ["c_sk_dexuat", "c_sk_duyet", "c_sk_homnay"],

  "/s/O": ["home_sau", "home_ban", "dk_chon"], "/s/O/ket-qua": ["kq_day", "kq_theo_doi"], "/s/O/thu-thach": ["hs_thu_thach"], "/s/O/thu-thach/*": ["hs_lam_bai"],
  "/s/O/phu-huynh": ["ph_hs"], "/s/O/ho-so": ["hs_ho_so"], "/s/O/su-kien": ["hs_su_kien"], "/s/O/vong-2": ["hs_vong2"], "/s/O/khao-sat": ["hs_khao_sat"],
  "/s/O/ban-can-su": ["hs_ban", "hs_ban_2clb"], "/s/O/ban-can-su?clb": ["hs_ban"], "/s/O/ban-can-su?clb,ngay": ["hs_ban"], "/s/O/cau-lac-bo": ["hs_clb"],
  "/parent": ["ph_con", "ph_trong"],
};
/** Biểu mẫu tìm (GET) mà trang nhận chuyển thẳng sang trang khác. */
const CHUYEN = { [`${HK}/diem-danh?clb,ngay`]: `${HK}/diem-danh/*?ngay` };
/** Trang chỉ mở được từ chỗ mà cảnh soi không dựng: nêu lý do ở đây, để một trang mới không có lối vào thì vẫn bị báo. */
const LOI_VAO_KHAC = {
  "/a/O/thoa-thuan-du-lieu": "thanh bên, và trang học kỳ khi trường chưa ký",
  "/a/O/passkey": "thanh bên, chỉ có khi bật passkey",
  "/t/O/danh-sach": "trang đầu mở kèm học kỳ (?hk)",
  "/s/O/khao-sat": "thông báo và trang đầu, chỉ có khi khảo sát đang mở",
};
/** Các trang đổi nút theo giai đoạn: đếm riêng từng giai đoạn, để một đường đi không ghép nút của hai giai đoạn khác nhau. */
const GIAI_DOAN = {
  "chuẩn bị": { "/a/O": ["a_chu_open"], [HK]: ["a_hk_setup_rong", "a_hk_precheck", "a_hk_open"], [`${HK}/phan-bo`]: ["a_pb_closed_rong"] },
  "xếp chỗ": { "/a/O": ["a_chu_xep"], [HK]: ["a_hk_demand"], [`${HK}/phan-bo`]: ["a_pb_demand", "a_pb_allocated"] },
  "sau công bố": { "/a/O": ["a_chu_publish"], [HK]: ["a_hk_publish"], [`${HK}/phan-bo`]: ["a_pb_publish"] },
};
const DAU = ["/a/O", "/t/O", "/s/O", "/parent"];
/** Phần của đường dẫn là tên trang; phần còn lại là mã. */
const TEN_TRANG = new Set(Object.keys(CANH).flatMap((k) => k.split("?")[0].split("/")));

/** Đường dẫn thật -> trạng thái trong bảng trên (bỏ tham số không đổi trang). Không có trong bảng thì null. */
export function trangThaiCua(href, tai) {
  if (!href || href.startsWith("[object") || /^(mailto|tel|https?):/.test(href)) return null;
  const [gocTai] = tai.split("?");
  const [duongVa, truyVan = ""] = href.split("#")[0].split("?");
  if (!duongVa && !truyVan) return null;
  let duong = duongVa || gocTai;
  if (duong !== gocTai) {
    const p = duong.replace(/^\/en(?=\/)/, "").split("/").filter(Boolean);
    if (["a", "t", "s"].includes(p[0]) && p[1]) p[1] = "O";
    duong = `/${p.map((x, i) => (i > 1 && !TEN_TRANG.has(x) ? "*" : x)).join("/")}`;
  }
  const khoa = [...new URLSearchParams(truyVan).keys()].sort();
  const du = `${duong}?${khoa.join(",")}`;
  if (du in CANH) return du;
  return khoa.map((k) => `${duong}?${k}`).find((k) => k in CANH) ?? (duong in CANH ? duong : null);
}

/** Số hàng gấp đang đóng phải mở mới thấy phần tử (nằm trong <summary> thì không cần mở hàng đó). */
function soGap(el) {
  let n = 0;
  for (let d = el.parentElement?.closest("details"); d; d = d.parentElement?.closest("details")) {
    if (!d.open && el.closest("summary")?.parentElement !== d) n++;
  }
  return n;
}
/** Tên việc để đọc (bản tiếng Việt). */
function ten(el) {
  const c = el.cloneNode(true);
  c.querySelectorAll("[aria-hidden='true'], svg").forEach((x) => x.remove());
  return c.textContent.replace(/\s+/g, " ").trim().slice(0, 60);
}

/** Mọi bước đi và mọi việc của một cảnh, với số lần bấm tính từ trang đó. */
export function docCanh(html, tai) {
  const doc = new JSDOM(html).window.document;
  const di = [], viec = [];
  for (const a of doc.querySelectorAll("a[href]")) {
    const href = a.getAttribute("href");
    if (href.startsWith("/api/") || a.hasAttribute("download")) { viec.push({ ten: ten(a), bam: soGap(a) + 1 }); continue; }
    const toi = trangThaiCua(href, tai);
    if (toi && toi !== tai) di.push({ toi, bam: soGap(a) + 1 });
  }
  for (const f of doc.querySelectorAll("form")) {
    const nut = [...f.querySelectorAll("button")].filter((b) => b.type === "submit" && !b.hidden);
    const tep = f.querySelectorAll("input[type=file]").length;
    if ((f.getAttribute("method") ?? "").toLowerCase() === "get") {
      const goc = tai.split("?")[0];
      const khoa = [...f.elements].map((x) => x.name).filter(Boolean).sort();
      const du = `${goc}?${khoa.join(",")}`;
      const toi = CHUYEN[du] ?? [du, ...khoa.map((k) => `${goc}?${k}`)].find((k) => k in CANH);
      if (toi && toi !== tai && nut[0]) di.push({ toi, bam: soGap(nut[0]) + 1 });
      continue;
    }
    for (const b of nut) viec.push({ ten: ten(b), bam: soGap(b) + 1 + tep });
  }
  // Nút hỏi lại trước khi xoá: bấm mở câu hỏi rồi bấm xác nhận.
  for (const b of doc.querySelectorAll("button[aria-expanded='false']")) viec.push({ ten: ten(b), bam: soGap(b) + 2 });
  return { di, viec };
}

/** Đường ngắn nhất từ trang đầu tới từng trạng thái, rồi tới từng việc. */
export function dem(canh) {
  const xa = new Map(DAU.map((d) => [d, { bam: 0, qua: [d] }]));
  for (let doi = true; doi;) {
    doi = false;
    for (const [tai, { di }] of canh) {
      const x = xa.get(tai);
      if (!x) continue;
      for (const { toi, bam } of di) {
        // Mỗi cổng đếm từ trang đầu của chính nó.
        if (DAU.includes(toi)) continue;
        if ((xa.get(toi)?.bam ?? Infinity) > x.bam + bam) { xa.set(toi, { bam: x.bam + bam, qua: [...x.qua, toi] }); doi = true; }
      }
    }
  }
  const viec = new Map();
  for (const [tai, c] of canh) {
    const x = xa.get(tai);
    if (!x) continue;
    for (const v of c.viec) {
      const khoa = `${tai} | ${v.ten.replace(/\d+/g, "N")}`;
      const bam = x.bam + v.bam;
      if ((viec.get(khoa)?.bam ?? Infinity) > bam) viec.set(khoa, { bam, trang: tai, ten: v.ten, qua: x.qua });
    }
  }
  return { viec: [...viec.values()].sort((a, b) => b.bam - a.bam || a.trang.localeCompare(b.trang)), xa, lac: [...canh.keys()].filter((k) => !xa.has(k)) };
}

function chay() {
  const can = new Set([CANH, ...Object.values(GIAI_DOAN)].flatMap((x) => Object.values(x).flat()));
  const thieu = [...can].filter((c) => !existsSync(join(RA, `${c}_vi.html`)));
  if (thieu.length) { console.error(`Thiếu cảnh soi trong ${RA}: ${thieu.join(", ")}. Chạy vitest với scripts/soi/vitest.config.ts trước.`); process.exit(2); }
  const nho = new Map();
  const doc = (c, tai) => { const k = `${c} ${tai}`; if (!nho.has(k)) nho.set(k, docCanh(readFileSync(join(RA, `${c}_vi.html`), "utf8"), tai)); return nho.get(k); };
  const dung = (bang) => new Map(Object.entries(bang).map(([tai, ds]) => {
    const c = ds.map((x) => doc(x, tai));
    return [tai, { di: c.flatMap((x) => x.di), viec: c.flatMap((x) => x.viec) }];
  }));
  const chung = dem(dung(CANH));
  const lac = chung.lac.filter((k) => !(k in LOI_VAO_KHAC));
  // Mỗi việc lấy lần đếm dài nhất trong các giai đoạn mà việc đó mở được.
  const viec = new Map(chung.viec.filter((v) => !v.trang.startsWith("/a/")).map((v) => [`${v.trang} ${v.ten}`, v]));
  for (const [gd, doi] of Object.entries(GIAI_DOAN)) {
    for (const v of dem(dung({ ...CANH, ...doi })).viec) {
      const k = `${v.trang} ${v.ten}`;
      if (v.trang.startsWith("/a/") && !(viec.get(k)?.bam >= v.bam)) viec.set(k, { ...v, gd });
    }
  }
  const ds = [...viec.values()].sort((a, b) => b.bam - a.bam || a.trang.localeCompare(b.trang));
  const qua = ds.filter((v) => v.bam > TOI_DA);
  const phanBo = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [n, ds.filter((v) => v.bam === n).length]).filter(([, n]) => n);
  console.log(`${ds.length} việc trên ${Object.keys(CANH).length} trang. ${phanBo.map(([b, n]) => `${b} lần bấm: ${n}`).join("; ")}.`);
  for (const v of process.argv.includes("--bang") ? ds : qua) console.log(`${v.bam}  ${v.ten}  [${v.qua.join(" > ")}]${v.gd ? `  (${v.gd})` : ""}`);
  if (lac.length) console.log(`Không có lối vào từ trang đầu: ${lac.join(", ")}`);
  if (qua.length || lac.length) { console.error(`${qua.length} việc quá ${TOI_DA} lần bấm, ${lac.length} trang không có lối vào.`); process.exit(1); }
}
if (process.argv[1]?.endsWith("kiem-lan-bam.mjs")) chay();
