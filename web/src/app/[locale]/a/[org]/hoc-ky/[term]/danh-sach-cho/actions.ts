"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/a/[org]/hoc-ky/[term]/danh-sach-cho";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

/** C6: admin mời ngay em kế tiếp trong danh sách chờ của một CLB nếu còn chỗ (ví dụ sau khi tăng sức chứa). */
export async function moiTiepTheoAction(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const term = chuoi(f, "term");
  const club = chuoi(f, "club");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org) || !UUID.test(term)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/a/${org}/hoc-ky/${term}/danh-sach-cho`);
  if (!UUID.test(club)) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc<{ da_moi: number }>("moi_tiep_theo", { p_club: club });
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daMoiTiepTheo", params: { n: r.data?.da_moi ?? 0 } })
    : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
