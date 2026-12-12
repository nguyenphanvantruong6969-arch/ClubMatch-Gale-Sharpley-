"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { chuanHoaLyDo } from "@/lib/che_do/chi_doc";
import { hrefCong, urlVoiFlash } from "@/lib/portal/dieu_huong";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : "");

/** A6: PA bật hoặc tắt chế độ chỉ đọc. Quyền nằm trong hàm SQL `dat_che_do_chi_doc` (chỉ platform_admin; ghi audit_log). */
export async function datCheDoAction(f: FormData) {
  const locale = chuoi(f, "locale").trim();
  if (!/^[a-z]{2}$/.test(locale)) redirect("/");
  const goc = hrefCong(locale, "/super");
  const bat = chuoi(f, "bat") === "1";
  const lyDo = chuanHoaLyDo(chuoi(f, "ly_do"));
  if (lyDo === null) redirect(urlVoiFlash(goc, { loi: { code: "du_lieu_sai", params: {} } }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc("dat_che_do_chi_doc", { p_bat: bat, p_ly_do: bat && lyDo ? lyDo : null });
  redirect(r.ok ? urlVoiFlash(goc, { ok: bat ? "daBatChiDoc" : "daTatChiDoc" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
