"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { gomDanhSach, guiVong2 } from "@/lib/phan_bo/vong2";

/** BS2: nộp danh sách vòng 2 của MỘT buổi. Hàm SQL kiểm em chưa có chỗ, cửa còn mở, CLB còn chỗ, tối đa 5. */
export async function guiVong2Action(f: FormData) {
  const chuoi = (k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");
  const locale = chuoi("locale");
  const org = chuoi("org");
  const term = chuoi("term");
  const buoi = chuoi("buoi");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect("/");
  const goc = hrefCong(locale, `/s/${org}/vong-2`);
  const ds = gomDanhSach(f.getAll("clb").map((x) => (typeof x === "string" ? x : "")), UUID);
  if (!UUID.test(term) || !UUID.test(buoi) || ds === null) redirect(urlVoiFlash(goc, { loi: { code: "du_lieu_sai", params: {} } }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await guiVong2(p.rest, term, buoi, ds);
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daGuiVong2" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
