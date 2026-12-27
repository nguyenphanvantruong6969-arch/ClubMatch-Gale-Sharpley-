"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { gomDanhSach, guiVong2, laPhamVi, TOI_DA_DOI_CLB, TOI_DA_NGUYEN_VONG_VONG2 } from "@/lib/phan_bo/vong2";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/s/[org]/vong-2";

/**
 * BS2 / T1-5: nộp danh sách của MỘT buổi. Phạm vi `chua_co_cho` (em chưa có chỗ, tối đa 5) hoặc `doi_clb` ("Cơ hội thứ hai": em đang có
 * chỗ xin đổi, không giới hạn 5). Hàm SQL kiểm cửa còn mở, em thuộc diện, CLB đang mở.
 */
export async function guiVong2Action(f: FormData) {
  const chuoi = (k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");
  const locale = chuoi("locale");
  const org = chuoi("org");
  const term = chuoi("term");
  const buoi = chuoi("buoi");
  const phamVi = chuoi("pham_vi") || "chua_co_cho";
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/s/${org}/vong-2`);
  const toiDa = phamVi === "doi_clb" ? TOI_DA_DOI_CLB : TOI_DA_NGUYEN_VONG_VONG2;
  const ds = gomDanhSach(f.getAll("clb").map((x) => (typeof x === "string" ? x : "")), UUID, toiDa);
  if (!UUID.test(term) || !UUID.test(buoi) || ds === null || !laPhamVi(phamVi)) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await guiVong2(p.rest, term, buoi, ds, phamVi);
  const ok = phamVi === "doi_clb" ? (ds.length ? "daGuiDoiClb" : "daRutDoiClb") : "daGuiVong2";
  redirect(r.ok ? urlVoiFlash(goc, { ok }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
