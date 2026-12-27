"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { chanPhienCu } from "@/lib/auth/vua_dang_nhap";
import { chuanHoaLyDo } from "@/lib/che_do/chi_doc";
import { chuanHoaLyDoMoKhoa, dongMoKhoa, moKhoa } from "@/lib/che_do/mo_khoa";
import { hrefCong, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { duyetDon, SLUG_DON, tuChoiDon } from "@/lib/truong/dang_ky";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/super";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : "");

/** A6: PA bật hoặc tắt chế độ chỉ đọc. Quyền nằm trong hàm SQL `dat_che_do_chi_doc` (chỉ platform_admin; ghi audit_log). */
export async function datCheDoAction(f: FormData) {
  const locale = chuoi(f, "locale").trim();
  if (!/^[a-z]{2}$/.test(locale)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, "/super");
  const bat = chuoi(f, "bat") === "1";
  const lyDo = chuanHoaLyDo(chuoi(f, "ly_do"));
  if (lyDo === null) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const cu = await chanPhienCu(DUONG);
  if (cu) redirect(urlVoiFlash(goc, { loi: cu }));
  const r = await p.rest.rpc("dat_che_do_chi_doc", { p_bat: bat, p_ly_do: bat && lyDo ? lyDo : null });
  redirect(r.ok ? urlVoiFlash(goc, { ok: bat ? "daBatChiDoc" : "daTatChiDoc" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

const UUID_DON = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** D7: PA duyệt một đơn đăng ký trường (tạo trường, người nộp thành admin). Quyền nằm trong hàm SQL. */
export async function duyetDonAction(f: FormData) {
  const locale = chuoi(f, "locale").trim();
  if (!/^[a-z]{2}$/.test(locale)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, "/super");
  const id = chuoi(f, "id").trim();
  const slug = chuoi(f, "slug").trim().toLowerCase();
  if (!UUID_DON.test(id) || (slug !== "" && !SLUG_DON.test(slug))) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "slug_sai") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const cu = await chanPhienCu(DUONG);
  if (cu) redirect(urlVoiFlash(goc, { loi: cu }));
  const r = await duyetDon(p.rest, id, slug || null);
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daDuyetTruong", params: { slug: r.data?.slug ?? "" } }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

/** D7: PA từ chối một đơn, kèm lý do người nộp sẽ đọc. */
export async function tuChoiDonAction(f: FormData) {
  const locale = chuoi(f, "locale").trim();
  if (!/^[a-z]{2}$/.test(locale)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, "/super");
  const id = chuoi(f, "id").trim();
  const lyDo = chuoi(f, "ly_do").trim();
  if (!UUID_DON.test(id) || lyDo.length < 1 || lyDo.length > 500) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "can_ly_do") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await tuChoiDon(p.rest, id, lyDo);
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daTuChoiTruong" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

/** LT4: PA mở khoá khẩn một trường (lý do bắt buộc, tự đóng sau 1 giờ, ghi audit_log; admin trường thấy). */
export async function moKhoaAction(f: FormData) {
  const locale = chuoi(f, "locale").trim();
  if (!/^[a-z]{2}$/.test(locale)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, "/super");
  const org = chuoi(f, "org").trim();
  const lyDo = chuanHoaLyDoMoKhoa(chuoi(f, "ly_do"));
  if (!UUID_DON.test(org)) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "khong_tim_thay") }));
  if (lyDo === null) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "ly_do_mo_khoa") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const cu = await chanPhienCu(DUONG);
  if (cu) redirect(urlVoiFlash(goc, { loi: cu }));
  const r = await moKhoa(p.rest, org, lyDo);
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daMoKhoa" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

/** LT4: PA đóng sớm một lần mở khoá của mình. */
export async function dongMoKhoaAction(f: FormData) {
  const locale = chuoi(f, "locale").trim();
  if (!/^[a-z]{2}$/.test(locale)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, "/super");
  const id = chuoi(f, "id").trim();
  if (!UUID_DON.test(id)) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "khong_tim_thay") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await dongMoKhoa(p.rest, id);
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daDongMoKhoa" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
