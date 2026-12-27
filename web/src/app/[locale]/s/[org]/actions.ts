"use server";
import { layPhien } from "@/lib/auth/phien";
import { TOI_DA_NGUYEN_VONG } from "@/lib/hoc_ky/phieu_dang_ky";
import { UUID } from "@/lib/portal/dieu_huong";
import type { Kq } from "@/lib/db/rest";
import { loiDauVao } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/s/[org]";

export interface NgayGui { day_id: string; clubs: string[]; medals: Record<string, string>; is_default: boolean }
export interface KetQuaLuu { registration_id: string; status: "draft" | "submitted"; version: number }

const sai = (code: string): Kq<KetQuaLuu> => ({ ok: false, data: null, errors: [{ code, params: {} }] });

/**
 * Lưu nháp hoặc NỘP phiếu. Hàm SQL `luu_dang_ky` chạy với quyền của chính học sinh (RLS: chỉ phiếu của mình, chỉ khi OPEN)
 * và ghi nguyên tử. Ở đây chỉ kiểm hình dạng dữ liệu rồi chuyển tiếp; mã lỗi trả về dạng `{code, params}`.
 */
export async function luuDangKy(termId: string, ngay: NgayGui[], nop: boolean): Promise<Kq<KetQuaLuu>> {
  if (!UUID.test(termId) || !Array.isArray(ngay) || ngay.length > 20) return sai("du_lieu_sai");
  for (const d of ngay) {
    if (!d || !UUID.test(d.day_id) || !Array.isArray(d.clubs) || d.clubs.length > TOI_DA_NGUYEN_VONG || !d.clubs.every((c) => UUID.test(c))) return sai("du_lieu_sai");
    if (!d.medals || typeof d.medals !== "object" || !Object.entries(d.medals).every(([k, v]) => UUID.test(k) && ["GOLD", "SILVER", "BRONZE"].includes(v) && d.clubs.includes(k))) return sai("du_lieu_sai");
  }
  const p = await layPhien();
  if ("loi" in p) return sai(p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh");
  return p.rest.rpc<KetQuaLuu>("luu_dang_ky", { p_term: termId, p_ngay: ngay, p_nop: nop === true });
}

/** XT1: thêm hoặc bỏ dấu quan tâm của CHÍNH học sinh (hàm SQL kiểm quyền). Không ghi phân tích: dấu là riêng tư. */
export async function danhDauClb(clubId: string, danhDau: boolean): Promise<Kq<unknown>> {
  if (!UUID.test(clubId)) return { ok: false, data: null, errors: [loiDauVao(DUONG, "du_lieu_sai")] };
  const p = await layPhien();
  if ("loi" in p) return { ok: false, data: null, errors: [{ code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} }] };
  return p.rest.rpc("danh_dau_clb", { p_club: clubId, p_danh_dau: danhDau === true });
}
