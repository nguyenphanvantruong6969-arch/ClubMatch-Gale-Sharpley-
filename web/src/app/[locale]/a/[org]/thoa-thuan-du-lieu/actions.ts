"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { PHIEN_BAN_THOA_THUAN_DU_LIEU } from "@/lib/dong_y/phien_ban";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/a/[org]/thoa-thuan-du-lieu";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

/**
 * A5: admin trường ký thỏa thuận xử lý dữ liệu thay mặt trường. Quyền và kiểm dữ liệu nằm trong hàm SQL
 * `ky_thoa_thuan_du_lieu` (chỉ school_admin của trường hoặc PA; ghi organization, consent 'school_data', audit_log).
 */
export async function kyThoaThuanAction(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const orgId = chuoi(f, "orgId");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/a/${org}/thoa-thuan-du-lieu`);
  if (!UUID.test(orgId)) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "khong_tim_thay") }));
  if (f.get("uy_quyen") !== "1") redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "chua_xac_nhan_uy_quyen") }));
  const ten = chuoi(f, "ten");
  const chucVu = chuoi(f, "chuc_vu");
  if (ten.length < 1 || ten.length > 200 || chucVu.length < 1 || chucVu.length > 200) {
    redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  }
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc("ky_thoa_thuan_du_lieu", { p_org: orgId, p_phien_ban: PHIEN_BAN_THOA_THUAN_DU_LIEU, p_ten: ten, p_chuc_vu: chucVu });
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daKyThoaThuan" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
