// AV1 (ASVS 16.3.1, 16.3.2, 16.3.3): một dòng JSON cho mỗi sự kiện bảo mật, ra log của máy chủ (docs/bao_mat/NHAT_KY.md).
// Chỉ nhận tên sự kiện và kết quả trong danh sách, mã lý do, id người dùng và tên đường: không bao giờ email, mã, token hay địa chỉ IP.

export type SuKienBaoMat =
  | "gui_ma_email"
  | "dang_nhap_ma_email"
  | "dang_nhap_ngoai"
  | "dang_xuat"
  | "dong_phien"
  | "them_passkey"
  | "go_passkey"
  | "xac_nhan_passkey"
  | "dung_ma_khoi_phuc"
  | "phan_quyen"
  | "tu_choi_du_lieu"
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

// AV1 (ASVS 16.2.4): mọi log máy chủ của ứng dụng cùng một dạng: một dòng JSON có `loai` và `luc` (UTC).
const dong = (loai: "loi" | "csp", them: Record<string, string>) => JSON.stringify({ loai, luc: new Date().toISOString(), ...them });

/** Lỗi không lường trước ở máy chủ: chỉ nơi xảy ra và TÊN lỗi (thông điệp có thể chứa dữ liệu học sinh). */
export function ghiLoi(noi: string, ten: string): void {
  console.error(dong("loi", { noi: DUONG.test(noi) ? noi : "/", ten: /^[A-Za-z]{1,40}$/.test(ten) ? ten : "Error" }));
}

/** Báo cáo vi phạm CSP (người gọi đã lọc chỉ thị và gốc bị chặn). */
export function ghiCsp(chiThi: string, goc: string): void {
  console.warn(dong("csp", { chi_thi: chiThi, goc }));
}
