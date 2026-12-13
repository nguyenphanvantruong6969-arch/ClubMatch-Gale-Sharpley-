/** A7: đọc/ghi thành viên qua Data API của Neon bằng token của người dùng (RLS và hàm SQL quyết quyền). */
import type { Kq, Rest } from "@/lib/db/rest";
import type { DongNhap } from "./csv";

/** Cookie nhớ mã mời trong lúc người dùng đi đăng nhập (1 giờ). */
export const COOKIE_MA = "cm_ma_moi";

export const VAI_MOI = ["student", "club_staff", "homeroom", "parent"] as const;
export type VaiMoi = (typeof VAI_MOI)[number];

export interface MaMoi { id: string; role: VaiMoi; code: string; max_uses: number; used: number; expires_at: string | null; created_at: string }
export interface ChoDuyet { id: string; role: string; email: string; name: string; created_at: string }
export interface KetQuaNhap { them: number; cap_nhat: number; loi_dong: Array<{ code: string; params: { dong: number; ma?: string } }>; xem_truoc?: boolean }
export interface VaoTruong { org: string; role: string; status: "active" | "pending" | "left" }

export const docMaMoi = (rest: Rest, orgId: string) =>
  rest.select<MaMoi>("invite", `org_id=eq.${orgId}&select=id,role,code,max_uses,used,expires_at,created_at&order=created_at.desc&limit=50`);
export const taoMaMoi = (rest: Rest, orgId: string, uid: string, role: VaiMoi, maxUses: number, hetHan: string | null) =>
  rest.insert<MaMoi>("invite", { org_id: orgId, role, max_uses: maxUses, created_by: uid, ...(hetHan ? { expires_at: hetHan } : {}) });
export const xoaMaMoi = (rest: Rest, orgId: string, id: string) => rest.delete("invite", `id=eq.${id}&org_id=eq.${orgId}`);
export const docChoDuyet = (rest: Rest, orgId: string) => rest.rpc<ChoDuyet[]>("danh_sach_cho_duyet", { p_org: orgId });
/** Duyệt (pending -> active) hoặc từ chối (pending -> left); trigger W2 chỉ cho đúng hai bước này. */
export const quyetDinh = (rest: Rest, orgId: string, id: string, duyet: boolean) =>
  rest.patch("membership", `id=eq.${id}&org_id=eq.${orgId}&status=eq.pending`, { status: duyet ? "active" : "left" });
export const nhapDanhSach = (rest: Rest, orgId: string, rows: DongNhap[], xemTruoc: boolean) =>
  rest.rpc<KetQuaNhap>("nhap_danh_sach", { p_org: orgId, p_rows: rows, p_chi_xem_truoc: xemTruoc });
export const demDanhSach = async (rest: Rest, orgId: string): Promise<Kq<{ tong: number; daVao: number }>> => {
  const r = await rest.select<{ claimed_by: string | null }>("roster_entry", `org_id=eq.${orgId}&select=claimed_by&limit=5000`);
  if (!r.ok) return { ok: false, data: null, errors: r.errors };
  const d = r.data ?? [];
  return { ok: true, data: { tong: d.length, daVao: d.filter((x) => x.claimed_by).length }, errors: [] };
};
export const thamGia = (rest: Rest, ma: string | null) => rest.rpc<{ vao: VaoTruong[] }>("tham_gia", { p_ma: ma });

/** Tên miền trường: chữ thường, bỏ "@" và khoảng trắng đầu cuối. Rỗng = tắt tự duyệt. */
export function chuanHoaTenMien(s: string): string | null {
  const t = s.trim().toLowerCase().replace(/^@/, "");
  return t === "" ? null : t;
}

/**
 * S4: tên miền email tự duyệt chỉ platform admin đặt hoặc đổi (CSDL cũng chặn bằng trigger; kiểm ở đây để báo lỗi rõ).
 * Mỗi tên miền chỉ một trường (chỉ mục duy nhất): trùng -> `ten_mien_da_co`.
 */
export async function luuTenMien(rest: Rest, orgId: string, tenMien: string | null): Promise<Kq<unknown>> {
  const pa = await rest.rpc<boolean>("is_platform_admin", {});
  if (!pa.ok || pa.data !== true) return { ok: false, data: null, errors: [{ code: "ten_mien_chi_pa", params: {} }] };
  const r = await rest.patch("organization", `id=eq.${orgId}`, { email_domain: tenMien });
  if (r.ok) return r;
  const c = r.errors[0]?.code;
  const code = c === "du_lieu_sai" ? "ten_mien_sai" : c === "da_ton_tai" ? "ten_mien_da_co" : (c ?? "loi_chung");
  return { ok: false, data: null, errors: [{ code, params: {} }] };
}

/** Mã mời: 10 chữ/số in hoa (bảng `invite`). Người dùng có thể gõ thường hoặc có khoảng trắng. */
export function chuanHoaMaMoi(s: string): string | null {
  const t = s.replace(/\s+/g, "").toUpperCase();
  return /^[A-Z0-9]{10}$/.test(t) ? t : null;
}

/** Số ngày hiệu lực -> thời điểm hết hạn (ISO), hoặc null khi không giới hạn. */
export function hetHanSau(ngay: number, bayGio = Date.now()): string | null {
  return Number.isInteger(ngay) && ngay > 0 && ngay <= 365 ? new Date(bayGio + ngay * 86_400_000).toISOString() : null;
}

/** Mã mời hết lượt hoặc quá hạn (so với lúc gọi). */
export function maHetHieuLuc(m: Pick<MaMoi, "used" | "max_uses" | "expires_at">, bayGio: number = Date.now()): boolean {
  if (m.used >= m.max_uses) return true;
  return m.expires_at !== null && new Date(m.expires_at).getTime() < bayGio;
}
