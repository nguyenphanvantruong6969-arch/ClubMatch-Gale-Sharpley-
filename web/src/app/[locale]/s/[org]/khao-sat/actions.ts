"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { kiemTraGui } from "@/lib/phan_bo/khao_sat";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { quaNhip } from "@/lib/bao_mat/nhip";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/s/[org]/khao-sat";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : "");

/** BS1: trả lời (hoặc sửa) khảo sát cho một CLB em đang học. SQL `gui_khao_sat` kiểm cửa sổ, CLB hiện tại, chế độ chỉ đọc. */
export async function guiKhaoSatAction(f: FormData) {
  const locale = chuoi(f, "locale").trim();
  const org = chuoi(f, "org").trim();
  const term = chuoi(f, "term").trim();
  const club = chuoi(f, "club").trim();
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/s/${org}/khao-sat`);
  const v = kiemTraGui({ hai_long: chuoi(f, "hai_long"), chon_lai: chuoi(f, "chon_lai"), nhan_xet: chuoi(f, "nhan_xet") });
  if (!UUID.test(term) || !UUID.test(club) || !v.ok) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  if (await quaNhip(p.rest, "khao_sat_tuan3")) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "thao_tac_qua_nhanh") }));
  const r = await p.rest.rpc("gui_khao_sat", { p_term: term, p_club: club, p_hai_long: v.hai_long, p_chon_lai: v.chon_lai, p_nhan_xet: v.nhan_xet });
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daGuiKhaoSat" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
