"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { ND_MAX, TRANG_THAI_XU_LY } from "@/lib/phan_bo/khieu_nai";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/a/[org]/hoc-ky/[term]/khieu-nai";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

/** C4: admin đổi trạng thái một khiếu nại; chấp nhận / từ chối cần câu trả lời (hàm SQL kiểm quyền và giai đoạn). */
export async function xuLyKhieuNaiAction(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const term = chuoi(f, "term");
  const id = chuoi(f, "id");
  const trangThai = chuoi(f, "trang_thai");
  const traLoi = chuoi(f, "tra_loi");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org) || !UUID.test(term)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/a/${org}/hoc-ky/${term}/khieu-nai`);
  const canTraLoi = trangThai === "chap_nhan" || trangThai === "tu_choi";
  if (!UUID.test(id) || !(TRANG_THAI_XU_LY as readonly string[]).includes(trangThai)
      || (canTraLoi && [...traLoi].length < 5) || [...traLoi].length > ND_MAX) {
    redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  }
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc("xu_ly_khieu_nai", { p_id: id, p_trang_thai: trangThai, p_tra_loi: traLoi || null });
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daXuLyKhieuNai" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
