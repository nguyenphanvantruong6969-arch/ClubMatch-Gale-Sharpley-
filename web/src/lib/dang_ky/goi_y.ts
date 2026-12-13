/**
 * Gợi ý khi đăng ký (F4/A4): hàm THUẦN, chỉ để hiện lời khuyên. Không chặn nộp, không đổi nguyện vọng,
 * huy chương hay bất cứ thứ gì gửi lên máy chủ.
 */
import { mucCho, type ClbDangKy, type NgayDangKy, type Phieu } from "../hoc_ky/phieu_dang_ky";

export type DemCho = Record<string, { chosen: number; capacity: number | null }>;

/**
 * Một buổi nên có CLB dự phòng khi: em đã chọn ít nhất một CLB, không chọn CLB Tự do nào,
 * và MỌI CLB đã chọn đều đang có nhiều người chọn hơn số chỗ (theo bộ đếm chỗ).
 * CLB chưa có chỉ tiêu (không biết số chỗ) thì không tính là đông, nên buổi đó không bị cảnh báo.
 */
export function canDuPhong(thuTu: string[], loaiCua: (id: string) => ClbDangKy["type"], cho: DemCho): boolean {
  if (thuTu.length === 0) return false;
  return thuTu.every((id) => {
    if (loaiCua(id) === "FREE") return false;
    const c = cho[id];
    return !!c && mucCho(c.chosen, c.capacity).dong;
  });
}

/** Các buổi cần nhắc thêm CLB Tự do, theo thứ tự buổi; chỉ buổi thật sự có CLB Tự do để chọn. */
export function buoiCanDuPhong(ngay: NgayDangKy[], phieu: Phieu, clb: ClbDangKy[], cho: DemCho): NgayDangKy[] {
  const loai = new Map(clb.map((c) => [c.id, c.type]));
  const loaiCua = (id: string) => loai.get(id) ?? "LIMITED";
  return ngay.filter((d) => {
    const coTuDo = clb.some((c) => c.day_id === d.id && c.type === "FREE");
    return coTuDo && canDuPhong(phieu[d.id]?.thuTu ?? [], loaiCua, cho);
  });
}
