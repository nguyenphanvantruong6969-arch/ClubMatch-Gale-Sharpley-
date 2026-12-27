"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { docGhiChu } from "@/lib/phan_bo/ho_so";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/t/[org]/ho-so-clb";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

/** Trang quay về: hồ sơ ở cổng giáo viên hoặc ở trang học kỳ của admin. */
function goc(f: FormData): string | null {
  const [locale, org, term, club] = ["locale", "org", "term", "club"].map((k) => chuoi(f, k));
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org) || !UUID.test(term) || !UUID.test(club)) return null;
  return hrefCong(locale, chuoi(f, "ve") === "a" ? `/a/${org}/hoc-ky/${term}/ho-so-clb/${club}` : `/t/${org}/ho-so-clb/${club}`);
}

/** Gọi một hàm SQL rồi quay về trang hồ sơ; hàm SQL tự kiểm quyền và chế độ chỉ đọc. */
async function goi(g: string, ham: string, tham: Record<string, unknown> | null, ok: string): Promise<never> {
  if (!tham) redirect(urlVoiFlash(g, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(g, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc(ham, tham);
  redirect(r.ok ? urlVoiFlash(g, { ok }) : urlVoiFlash(g, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

const ghi = (f: FormData) => {
  const o = docGhiChu(f);
  return o && { p_viec_tot: o.viec_tot, p_kho_khan: o.kho_khan, p_goi_y: o.goi_y };
};
const theoId = (f: FormData) => (UUID.test(chuoi(f, "id")) ? { p_id: chuoi(f, "id") } : null);

export async function themBanGiaoAction(f: FormData) {
  const g = goc(f);
  if (!g) redirect(veTrangDau(DUONG));
  const o = ghi(f);
  await goi(g, "them_ban_giao", o && { p_club: chuoi(f, "club"), ...o }, "daThemBanGiao");
}

export async function suaBanGiaoAction(f: FormData) {
  const g = goc(f);
  if (!g) redirect(veTrangDau(DUONG));
  const id = theoId(f);
  const o = ghi(f);
  await goi(g, "sua_ban_giao", id && o && { ...id, ...o }, "daSuaBanGiao");
}

export async function xoaBanGiaoAction(f: FormData) {
  const g = goc(f);
  if (!g) redirect(veTrangDau(DUONG));
  await goi(g, "xoa_ban_giao", theoId(f), "daXoaBanGiao");
}

export async function noiHoSoAction(f: FormData) {
  const g = goc(f);
  if (!g) redirect(veTrangDau(DUONG));
  const id = chuoi(f, "goc_id");
  await goi(g, "noi_ho_so_clb", UUID.test(id) ? { p_club: chuoi(f, "club"), p_goc: id } : null, "daNoiHoSo");
}

export async function tachHoSoAction(f: FormData) {
  const g = goc(f);
  if (!g) redirect(veTrangDau(DUONG));
  await goi(g, "tach_ho_so_clb", { p_club: chuoi(f, "club") }, "daTachHoSo");
}
