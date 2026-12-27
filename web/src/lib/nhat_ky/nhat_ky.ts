/**
 * Logic thuần của trang nhật ký (F5/D4): đọc bộ lọc từ URL, dựng truy vấn PostgREST cho bảng `audit_log` và so sánh trước/sau.
 * Chỉ đọc. RLS (`audit_log_select`) mới là ranh giới: quản trị trường chỉ thấy dòng của trường mình.
 */
import type { Kq, Rest } from "../db/rest";

export const CO_TRANG = 50;
export const TRANG_TOI_DA = 1000;
/** Các `action` do hệ thống ghi hiện nay (trigger tổng quát ghi insert/update/delete; hàm SQL ghi các mã còn lại). */
export const HANH_DONG = ["insert", "update", "delete", "chuyen_giai_doan", "sao_chep_hoc_ky", "nhac_dang_ky", "import_scores", "void_question", "unvoid_question",
  "bao_doi_phong", "bao_nghi_buoi", "bao_ngay_nghi", "bat_buoc_hai", "bo_lien_ket_phu_huynh", "cam_ket_hat_giong", "cap_lai_ma_dang_nhap", "cap_ma_passkey", "chon_lan_xep", "cong_bo_vong_2", "dang_thong_bao_clb", "dat_ban_can_su", "dat_che_do_chi_doc", "dat_chu_de_clb", "dat_lai_passkey", "dat_lop_chu_nhiem", "dat_xem_truoc", "de_xuat_su_kien", "diem_danh", "diem_danh_ho", "doi_cho_tay", "dong_mo_khoa", "dong_vong_2", "duyet_nhap_thong_bao", "duyet_su_kien", "ghi_buoi", "gui_nhap_thong_bao", "huy_chon_lan_xep", "huy_su_kien", "huy_xac_nhan_tham_gia", "huy_yeu_cau_xoa_du_lieu", "khieu_nai_gui", "khieu_nai_xu_ly", "ky_thoa_thuan_du_lieu", "lich_clb", "lien_ket_phu_huynh", "loi_moi_huy", "loi_moi_nhan", "loi_moi_tao", "loi_moi_tu_choi", "luu_gioi_thieu_clb", "ma_phu_huynh_tao", "mo_khoa_khan", "mo_lai_buoi", "mo_vong_2", "nhap_danh_sach", "noi_ho_so_clb", "phat_ma_dang_nhap", "rut_dong_y_phu_huynh", "sua_ban_giao", "tach_ho_so_clb", "tat_buoc_hai", "them_ngay_nghi", "them_ban_giao", "tong_ket_su_kien", "tra_cho", "tra_cho_do_vang", "truong_dang_ky", "truong_duyet", "truong_huy_dang_ky", "truong_tu_choi", "xac_nhan_tham_gia", "xep_thu", "xep_vong_2", "xoa_ban_giao", "xoa_buoi_ho", "xoa_du_lieu_hoc_sinh", "xoa_ngay_nghi", "xoa_thong_bao_clb", "xuat_nghien_cuu", "yeu_cau_xoa_du_lieu"] as const;

export interface DongNhatKy {
  id: number;
  actor_id: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  before: unknown;
  after: unknown;
  at: string;
}

export interface BoLoc { action: string; tu: string; den: string; trang: number }

const NGAY = /^\d{4}-\d{2}-\d{2}$/;
const ngayHopLe = (s: string) => NGAY.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
const mot = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

/** Đọc `?action=&tu=&den=&trang=`; giá trị sai bị bỏ (không báo lỗi, trang vẫn mở). */
export function docBoLoc(sp: Record<string, string | string[] | undefined>): BoLoc {
  const action = mot(sp.action);
  const tu = mot(sp.tu);
  const den = mot(sp.den);
  const trang = Number(mot(sp.trang));
  return {
    action: /^[a-z_]{1,40}$/.test(action) ? action : "",
    tu: ngayHopLe(tu) ? tu : "",
    den: ngayHopLe(den) ? den : "",
    trang: Number.isInteger(trang) && trang >= 1 && trang <= TRANG_TOI_DA ? trang : 1,
  };
}

/** Ngày (YYYY-MM-DD, giờ Việt Nam) cộng `n` ngày. */
function congNgay(ngay: string, n: number): string {
  return new Date(Date.parse(`${ngay}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}

/** Truy vấn PostgREST: mới nhất trước, lấy THÊM một dòng để biết còn trang sau mà không cần đếm. */
export function dungTruyVan(orgId: string, loc: BoLoc): string {
  const q = [`org_id=eq.${encodeURIComponent(orgId)}`, "select=id,actor_id,action,entity,entity_id,before,after,at", "order=at.desc,id.desc"];
  if (loc.action) q.push(`action=eq.${encodeURIComponent(loc.action)}`);
  if (loc.tu) q.push(`at=gte.${encodeURIComponent(`${loc.tu}T00:00:00+07:00`)}`);
  if (loc.den) q.push(`at=lt.${encodeURIComponent(`${congNgay(loc.den, 1)}T00:00:00+07:00`)}`);
  q.push(`limit=${CO_TRANG + 1}`, `offset=${(loc.trang - 1) * CO_TRANG}`);
  return q.join("&");
}

export interface TrangNhatKy { dong: DongNhatKy[]; coTrangSau: boolean }

export async function docNhatKy(rest: Rest, orgId: string, loc: BoLoc): Promise<Kq<TrangNhatKy>> {
  const r = await rest.select<DongNhatKy>("audit_log", dungTruyVan(orgId, loc));
  if (!r.ok) return { ok: false, data: null, errors: r.errors };
  const ds = r.data ?? [];
  return { ok: true, errors: [], data: { dong: ds.slice(0, CO_TRANG), coTrangSau: ds.length > CO_TRANG } };
}

/** Đường dẫn tới một trang khác, giữ bộ lọc (trang 1 thì bỏ `trang`). */
export function hrefTrang(goc: string, loc: BoLoc, trang: number): string {
  const q = new URLSearchParams();
  if (loc.action) q.set("action", loc.action);
  if (loc.tu) q.set("tu", loc.tu);
  if (loc.den) q.set("den", loc.den);
  if (trang > 1) q.set("trang", String(trang));
  const s = q.toString();
  return s ? `${goc}?${s}` : goc;
}

export type KieuDoi = "them" | "xoa" | "doi";
export interface DongDoi { khoa: string; kieu: KieuDoi; truoc: string; sau: string }

const GIOI_HAN = 160;
function chu(v: unknown): string {
  const s = typeof v === "string" ? v : JSON.stringify(v) ?? String(v);
  return s.length > GIOI_HAN ? `${s.slice(0, GIOI_HAN)}…` : s;
}
const laDoiTuong = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * So sánh `before` và `after` thành các dòng dễ đọc, xếp theo tên cột.
 * insert (before rỗng): mọi cột là "them"; delete (after rỗng): mọi cột là "xoa"; update: chỉ cột có giá trị khác.
 * Giá trị không phải đối tượng (null, mảng...) coi như rỗng.
 */
export function soSanh(before: unknown, after: unknown): DongDoi[] {
  const b = laDoiTuong(before) ? before : {};
  const a = laDoiTuong(after) ? after : {};
  const khoa = [...new Set([...Object.keys(b), ...Object.keys(a)])].sort();
  const ra: DongDoi[] = [];
  for (const k of khoa) {
    const coB = k in b;
    const coA = k in a;
    if (coB && coA) {
      if (JSON.stringify(b[k]) !== JSON.stringify(a[k])) ra.push({ khoa: k, kieu: "doi", truoc: chu(b[k]), sau: chu(a[k]) });
    } else if (coA) {
      ra.push({ khoa: k, kieu: "them", truoc: "", sau: chu(a[k]) });
    } else {
      ra.push({ khoa: k, kieu: "xoa", truoc: chu(b[k]), sau: "" });
    }
  }
  return ra;
}

/** "dd/MM/yyyy HH:mm:ss" theo giờ Việt Nam; chuỗi hỏng -> "". */
export function gioVnDayDu(iso: string): string {
  const d = Date.parse(iso);
  if (!Number.isFinite(d)) return "";
  const s = new Date(d + 7 * 3600_000).toISOString();
  return `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)} ${s.slice(11, 19)}`;
}

/** Tám ký tự đầu của mã người làm (đủ để phân biệt; không có tên vì trang này chỉ đọc bảng nhật ký). */
export const rutMa = (id: string | null) => (id ? id.slice(0, 8) : "");

/** BM5: kết quả kiểm chuỗi băm của nhật ký một trường (`kiem_chuoi_audit`, chỉ quản trị trường). */
export interface KiemChuoi {
  hop_le: boolean;
  so_dong: number;
  dong_cu_chua_noi: number;
  dong_cuoi: { chuoi_so: number; bam: string } | null;
  dut: { chuoi_so: number; id?: number; ly_do: "thieu_dong" | "sai_bam_truoc" | "sai_noi_dung" } | null;
}

export function kiemChuoi(rest: Rest, orgId: string): Promise<Kq<KiemChuoi>> {
  return rest.rpc<KiemChuoi>("kiem_chuoi_audit", { p_org: orgId });
}
