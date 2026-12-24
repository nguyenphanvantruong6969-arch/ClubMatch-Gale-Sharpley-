/**
 * Thẻ chi tiết CLB ở bước chọn (F3/A3): hàm THUẦN dựng nội dung hiển thị. Không ghi gì, không đổi nguyện vọng hay huy chương.
 * Ảnh CLB chưa hiện: cột `photo_path` có nhưng chưa có route nào phục vụ ảnh CLB (route media hiện chỉ cho bài làm).
 */
import type { ClbDangKy } from "../hoc_ky/phieu_dang_ky";

/** "dd/MM HH:mm" theo giờ Việt Nam; chuỗi hỏng -> "". */
export function ngayGioVn(iso: string): string {
  const d = Date.parse(iso);
  if (!Number.isFinite(d)) return "";
  const s = new Date(d + 7 * 3600_000).toISOString();
  return `${s.slice(8, 10)}/${s.slice(5, 7)} ${s.slice(11, 16)}`;
}

export interface ChiTietClb {
  ten: string;
  loai: ClbDangKy["type"];
  moTa: string;
  /** Sức chứa phòng (số nguyên dương) hoặc null khi không có. */
  sucChuaPhong: number | null;
  tuyenChon: boolean;
  /** Tuyển chọn: khung giờ thử thách đã biết, hoặc "sauKhiChon" khi chưa thấy được (RLS). Loại khác: null. */
  thuThach: { mo: string; dong: string } | "sauKhiChon" | null;
  /** XT1: các dòng giới thiệu có chữ; không có dòng nào thì không đặt. */
  gioiThieu?: { khoa: "buoi_thuong_lam" | "can_chuan_bi" | "nguoi_phu_trach"; chu: string }[];
}

export function chiTietClb(c: ClbDangKy): ChiTietClb {
  const tuyenChon = c.type === "SELECTIVE";
  const ph = c.room_capacity;
  const tt = c.thuThach;
  const mo = tt ? ngayGioVn(tt.opens_at) : "";
  const dong = tt ? ngayGioVn(tt.closes_at) : "";
  const gt = (["buoi_thuong_lam", "can_chuan_bi", "nguoi_phu_trach"] as const)
    .map((khoa) => ({ khoa, chu: c.gioiThieu?.[khoa]?.trim() ?? "" }))
    .filter((x) => x.chu);
  return {
    ...(gt.length ? { gioiThieu: gt } : {}),
    ten: c.name,
    loai: c.type,
    moTa: c.description?.trim() ?? "",
    sucChuaPhong: typeof ph === "number" && Number.isInteger(ph) && ph > 0 ? ph : null,
    tuyenChon,
    thuThach: !tuyenChon ? null : mo && dong ? { mo, dong } : "sauKhiChon",
  };
}
