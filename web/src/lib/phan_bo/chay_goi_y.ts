import "server-only";
import type { Kq, Rest } from "../db/rest";
import { goiPython } from "./chay";
import type { BuocThu, GoiYChiTieu } from "./goi_y_chi_tieu";
import { taiGoi } from "./tu_kiem";

/**
 * CT2: lấy gói ẩn danh của lần xếp đã công bố (BM4, kiểm thành viên trường + đã công bố) rồi nhờ động cơ tính gợi ý.
 * Hàm Python tự kiểm lại quyền quản trị bằng token của người gọi. Không ghi gì, không gửi tên hay mã thật của học sinh.
 */
export async function tinhGoiY(p: { rest: Rest; token: string }, termId: string, goc: string, buoc: BuocThu | null): Promise<Kq<GoiYChiTieu>> {
  const goi = await taiGoi(p.rest, termId);
  if (!goi.ok || !goi.data) return { ok: false, data: null, errors: goi.errors };
  return goiPython<GoiYChiTieu>(goc, "/api/phan_bo/goi_y_chi_tieu", p.token, {
    term_id: termId, seed: goi.data.hat_giong, du_lieu: goi.data.du_lieu, ket_qua: goi.data.ket_qua, ...(buoc ? { buoc: [buoc] } : {}),
  });
}
