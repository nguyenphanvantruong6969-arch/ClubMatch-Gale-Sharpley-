import "server-only";
import { sqlDichVu } from "../db/admin";
import type { Kq } from "../db/rest";
import type { TuKiem } from "./tu_kiem";

/**
 * BM4: đọc phần CÔNG KHAI của trang tự kiểm (ai có đường dẫn cũng xem, kể cả chưa đăng nhập). Hàm SQL `tu_kiem_ket_qua` chỉ trả
 * tên trường/học kỳ, cam kết, và sau công bố hạt giống + muối + băm kết quả; không có dữ liệu học sinh.
 */
export async function docTuKiem(termId: string): Promise<Kq<TuKiem>> {
  try {
    const [r] = await sqlDichVu()<{ kq: Kq<TuKiem> }>("select public.tu_kiem_ket_qua($1::uuid) as kq", [termId]);
    return r?.kq ?? { ok: false, data: null, errors: [{ code: "loi_chung", params: {} }] };
  } catch {
    return { ok: false, data: null, errors: [{ code: "khong_ket_noi", params: {} }] };
  }
}
