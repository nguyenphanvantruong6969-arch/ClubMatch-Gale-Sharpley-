// AV1 (ASVS 16.3.1, 16.3.2, 16.3.3): một dòng JSON cho mỗi sự kiện bảo mật, ra log của máy chủ (docs/bao_mat/NHAT_KY.md).
// Chỉ nhận tên sự kiện và kết quả trong danh sách, mã lý do, id người dùng và tên đường: không bao giờ email, mã, token hay địa chỉ IP.

export type SuKienBaoMat =
  | "gui_ma_email"
  | "dang_nhap_ma_email"
  | "dang_nhap_ngoai"
  | "dang_nhap_ma_ca_nhan"
  | "dang_xuat"
  | "dong_phien"
  | "xac_thuc_lai"
  | "them_passkey"
  | "go_passkey"
  | "xac_nhan_passkey"
  | "dung_ma_khoi_phuc"
  | "dung_ma_dang_ky"
  | "cap_ma_passkey"
  | "dat_lai_passkey"
  | "doi_buoc_hai_truong"
  | "phan_quyen"
  | "tu_choi_du_lieu"
  | "dau_vao_sai"
  | "nguon_goc"
  | "bi_mat_cron"
  | "loi_kiem_soat";

export type KetQuaSuKien = "thanh_cong" | "that_bai" | "tu_choi";

export interface ThemSuKien {
  /** Mã lỗi của ứng dụng (vd. `auth.code_wrong`), không phải câu chữ từ dịch vụ. */
  lyDo?: string;
  cach?: "google" | "microsoft" | "mot_phien" | "phien_khac" | "ma_hoc_sinh" | "ma_giao_vien";
  uid?: string;
  /** Nơi phát sinh (ASVS 16.2.1, bắt buộc): tên đường dạng mẫu (vd. `/api/lich/[term]`) hoặc dịch vụ bị gọi, không phải địa chỉ đầy đủ. */
  duong: string;
}

const LY_DO = /^[a-z0-9_.]{1,60}$/;
const UID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DUONG = /^\/[A-Za-z0-9_\-/[\]]{0,80}$/;

export function ghiSuKien(suKien: SuKienBaoMat, ketQua: KetQuaSuKien, them: ThemSuKien): void {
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

/**
 * ASVS 16.3.3: dữ liệu bị ứng dụng loại trước khi gọi cơ sở dữ liệu (ô sai dạng, mã trang bị sửa...). Có trần mỗi giờ cho cả tiến
 * trình, vì ai cũng gửi được dữ liệu sai.
 */
export const TRAN_DAU_VAO = 200;
let gio = 0;
let so = 0;
export function ghiDauVaoSai(duong: string, lyDo: string): void {
  const bayGio = Math.floor(Date.now() / 3_600_000);
  if (bayGio !== gio) { gio = bayGio; so = 0; }
  so += 1;
  if (so <= TRAN_DAU_VAO) ghiSuKien("dau_vao_sai", "tu_choi", { duong, lyDo });
  else if (so === TRAN_DAU_VAO + 1) ghiSuKien("dau_vao_sai", "tu_choi", { duong, lyDo: "bo_bot" });
}

/** ASVS 16.3.4: gọi một dịch vụ ngoài; hỏng (mạng, TLS, quá thời gian chờ) thì ghi rồi ném tiếp như cũ. */
export async function coGhiLoi<T>(duong: string, lyDo: string, goi: () => Promise<T>): Promise<T> {
  try {
    return await goi();
  } catch (e) {
    ghiSuKien("loi_kiem_soat", "that_bai", { duong, lyDo: (e as Error)?.name === "TimeoutError" ? `${lyDo}_cho` : lyDo });
    throw e;
  }
}

/** Lỗi không lường trước ở máy chủ: chỉ nơi xảy ra và TÊN lỗi (thông điệp có thể chứa dữ liệu học sinh). */
export function ghiLoi(noi: string, ten: string): void {
  console.error(dong("loi", { noi: DUONG.test(noi) ? noi : "/", ten: /^[A-Za-z]{1,40}$/.test(ten) ? ten : "Error" }));
}

/** Báo cáo vi phạm CSP (người gọi đã lọc chỉ thị và gốc bị chặn). */
export function ghiCsp(chiThi: string, goc: string): void {
  console.warn(dong("csp", { chi_thi: chiThi, goc }));
}
