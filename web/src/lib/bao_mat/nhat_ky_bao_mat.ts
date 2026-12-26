// AV1 (ASVS 16.3.1, 16.3.2, 16.3.3): một dòng JSON cho mỗi sự kiện bảo mật, ra log của máy chủ (docs/bao_mat/NHAT_KY.md).
// Chỉ nhận tên sự kiện và kết quả trong danh sách, mã lý do, id người dùng và tên đường: không bao giờ email, mã, token hay địa chỉ IP.

export type SuKienBaoMat =
  | "gui_ma_email"
  | "dang_nhap_ma_email"
  | "dang_nhap_ngoai"
  | "dang_xuat"
  | "dong_phien"
  | "phan_quyen"
  | "nguon_goc"
  | "bi_mat_cron"
  | "loi_kiem_soat";

export type KetQuaSuKien = "thanh_cong" | "that_bai" | "tu_choi";

export interface ThemSuKien {
  /** Mã lỗi của ứng dụng (vd. `auth.code_wrong`), không phải câu chữ từ dịch vụ. */
  lyDo?: string;
  cach?: "google" | "microsoft" | "mot_phien" | "phien_khac";
  uid?: string;
  /** Tên đường dạng mẫu (vd. `/api/lich/[term]`), không phải địa chỉ đầy đủ. */
  duong?: string;
}

const LY_DO = /^[a-z0-9_.]{1,60}$/;
const UID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DUONG = /^\/[A-Za-z0-9_\-/[\]]{0,80}$/;

export function ghiSuKien(suKien: SuKienBaoMat, ketQua: KetQuaSuKien, them: ThemSuKien = {}): void {
  console.log(JSON.stringify({
    loai: "bao_mat",
    luc: new Date().toISOString(),
    su_kien: suKien,
    ket_qua: ketQua,
    ...(them.lyDo && LY_DO.test(them.lyDo) ? { ly_do: them.lyDo } : {}),
    ...(them.cach ? { cach: them.cach } : {}),
    ...(them.uid && UID.test(them.uid) ? { uid: them.uid } : {}),
    ...(them.duong && DUONG.test(them.duong) ? { duong: them.duong } : {}),
  }));
}
