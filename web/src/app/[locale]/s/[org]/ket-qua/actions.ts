"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { LOAI_KHIEU_NAI, noiDungHopLe } from "@/lib/phan_bo/khieu_nai";
import { CAU_PHAN_HOI } from "@/lib/phan_bo/phan_hoi";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { quaNhip } from "@/lib/bao_mat/nhip";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/s/[org]/ket-qua";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

/** C3: một chạm = trả lời / đổi một câu. Hàm SQL `gui_phan_hoi` kiểm em có kết quả, học kỳ đã công bố, không chỉ đọc. */
export async function guiPhanHoiAction(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const term = chuoi(f, "term");
  const cau = chuoi(f, "cau");
  const giaTri = Number(chuoi(f, "gia_tri"));
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/s/${org}/ket-qua`);
  if (!UUID.test(term) || !(CAU_PHAN_HOI as readonly string[]).includes(cau) || ![1, 2, 3].includes(giaTri)) {
    redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  }
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  if (await quaNhip(p.rest, "result_feedback")) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "thao_tac_qua_nhanh") }));
  const r = await p.rest.rpc("gui_phan_hoi", { p_term: term, p_cau: cau, p_gia_tri: giaTri });
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daGuiPhanHoi" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

/** C4: gửi một khiếu nại về dữ liệu. Hàm SQL `gui_khieu_nai` kiểm hạn 3 ngày, tối đa 3 đơn, em có kết quả, không chỉ đọc. */
export async function guiKhieuNaiAction(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const term = chuoi(f, "term");
  const buoi = chuoi(f, "buoi");
  const loai = chuoi(f, "loai");
  const noiDung = chuoi(f, "noi_dung");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/s/${org}/ket-qua`);
  if (!UUID.test(term) || (buoi !== "" && !UUID.test(buoi)) || !(LOAI_KHIEU_NAI as readonly string[]).includes(loai) || !noiDungHopLe(noiDung)) {
    redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  }
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  if (await quaNhip(p.rest, "appeal")) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "thao_tac_qua_nhanh") }));
  const r = await p.rest.rpc("gui_khieu_nai", { p_term: term, p_day: buoi || null, p_loai: loai, p_noi_dung: noiDung });
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daGuiKhieuNai" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

/** C6: nhận hoặc từ chối một lời mời từ danh sách chờ. Hàm SQL kiểm lời mời là của em, còn hạn 48 giờ, đúng giai đoạn. */
export async function traLoiLoiMoiAction(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const id = chuoi(f, "id");
  const nhan = chuoi(f, "nhan");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/s/${org}/ket-qua`);
  if (!UUID.test(id) || (nhan !== "1" && nhan !== "0")) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc("tra_loi_loi_moi", { p_offer: id, p_nhan: nhan === "1" });
  redirect(r.ok ? urlVoiFlash(goc, { ok: nhan === "1" ? "daNhanLoiMoi" : "daTuChoiLoiMoi" })
    : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

/** C6: em trả chỗ của mình ở một buổi; chỗ đó được mời cho em kế tiếp trong danh sách chờ. */
export async function traChoAction(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const term = chuoi(f, "term");
  const buoi = chuoi(f, "buoi");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/s/${org}/ket-qua`);
  if (!UUID.test(term) || !UUID.test(buoi) || chuoi(f, "xac_nhan") !== "1") {
    redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  }
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc("tra_cho", { p_term: term, p_day: buoi });
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daTraCho" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
