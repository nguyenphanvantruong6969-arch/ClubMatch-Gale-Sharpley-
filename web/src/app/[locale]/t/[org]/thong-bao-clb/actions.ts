"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { chuanXuongDong, hopLe, NOI_DUNG_MAX, TIEU_DE_MAX } from "@/lib/thong_bao_clb/du_lieu";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/t/[org]/thong-bao-clb";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

function goc(f: FormData): { goc: string; club: string } {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const club = chuoi(f, "club");
  const term = chuoi(f, "term");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org) || !UUID.test(club)) redirect(veTrangDau(DUONG));
  // Trang admin gửi kèm học kỳ để quay về đúng cổng; còn lại về cổng giáo viên.
  const duong = UUID.test(term) ? `/a/${org}/hoc-ky/${term}/thong-bao-clb/${club}` : `/t/${org}/thong-bao-clb/${club}`;
  return { goc: hrefCong(locale, duong), club };
}

/** NF2: giáo viên CLB (hoặc admin) đăng một thông báo cho mọi em đang giữ chỗ ở CLB. */
export async function dangThongBaoAction(f: FormData) {
  const { goc: ve, club } = goc(f);
  const tieuDe = chuoi(f, "tieu_de");
  const noiDung = chuanXuongDong(chuoi(f, "noi_dung"));
  if (!hopLe(tieuDe, noiDung)) redirect(urlVoiFlash(ve, { loi: loiDauVao(DUONG, "thong_bao_sai_do_dai", { td: TIEU_DE_MAX, nd: NOI_DUNG_MAX }) }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(ve, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc<{ id: string; so_nhan: number }>("dang_thong_bao_clb", { p_club: club, p_tieu_de: tieuDe, p_noi_dung: noiDung });
  redirect(r.ok ? urlVoiFlash(ve, { ok: "daDangThongBao", params: { n: r.data?.so_nhan ?? 0 } })
    : urlVoiFlash(ve, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

/** NF2: người đăng hoặc admin xoá một thông báo (thông báo trong chuông của các em cũng được xoá). */
export async function xoaThongBaoAction(f: FormData) {
  const { goc: ve } = goc(f);
  const id = chuoi(f, "id");
  if (!UUID.test(id)) redirect(urlVoiFlash(ve, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(ve, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc<{ id: string }>("xoa_thong_bao_clb", { p_id: id });
  redirect(r.ok ? urlVoiFlash(ve, { ok: "daXoaThongBao", params: {} }) : urlVoiFlash(ve, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
