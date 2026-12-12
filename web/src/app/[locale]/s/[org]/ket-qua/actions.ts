"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { CAU_PHAN_HOI } from "@/lib/phan_bo/phan_hoi";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

/** C3: một chạm = trả lời / đổi một câu. Hàm SQL `gui_phan_hoi` kiểm em có kết quả, học kỳ đã công bố, không chỉ đọc. */
export async function guiPhanHoiAction(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const term = chuoi(f, "term");
  const cau = chuoi(f, "cau");
  const giaTri = Number(chuoi(f, "gia_tri"));
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect("/");
  const goc = hrefCong(locale, `/s/${org}/ket-qua`);
  if (!UUID.test(term) || !(CAU_PHAN_HOI as readonly string[]).includes(cau) || ![1, 2, 3].includes(giaTri)) {
    redirect(urlVoiFlash(goc, { loi: { code: "du_lieu_sai", params: {} } }));
  }
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc("gui_phan_hoi", { p_term: term, p_cau: cau, p_gia_tri: giaTri });
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daGuiPhanHoi" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
