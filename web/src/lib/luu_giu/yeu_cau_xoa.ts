/** LT2: yêu cầu xoá dữ liệu một học sinh (admin trường hoặc phụ huynh đã xác minh). Quyền do hàm SQL quyết. */
import type { Kq, Rest } from "@/lib/db/rest";

export const TOI_DA_LY_DO = 300;

export interface YeuCauXoa {
  id: string;
  vai: "school_admin" | "parent" | "platform_admin";
  ly_do: string | null;
  tao_luc: string;
  xoa_luc: string;
  trang_thai: "cho" | "da_huy" | "da_xoa";
  ten: string | null;
  ma_hs: string | null;
  lop: string | null;
}
export interface ConCoTheXoa { membership_id: string; org_name: string; ten: string | null; yeu_cau: { id: string; xoa_luc: string } | null }

/** Lý do: bỏ khoảng trắng đầu cuối, rỗng = không có; quá dài hoặc có ký tự điều khiển = sai. */
export function chuanHoaLyDo(s: string): { ok: true; ly_do: string | null } | { ok: false } {
  const t = s.trim();
  if (t === "") return { ok: true, ly_do: null };
  if (t.length > TOI_DA_LY_DO || /[\u0000-\u001f\u007f]/.test(t)) return { ok: false };
  return { ok: true, ly_do: t };
}

/** Số ngày còn lại trước khi xoá hẳn (làm tròn lên, không âm). */
export function soNgayCon(xoaLuc: string, bayGio: number = Date.now()): number {
  return Math.max(0, Math.ceil((new Date(xoaLuc).getTime() - bayGio) / 86_400_000));
}

export const dsYeuCauXoa = (rest: Rest, orgId: string) => rest.rpc<YeuCauXoa[]>("ds_yeu_cau_xoa", { p_org: orgId });
export const conCoTheXoa = (rest: Rest) => rest.rpc<ConCoTheXoa[]>("con_co_the_xoa", {});
export const yeuCauXoa = (rest: Rest, membershipId: string, lyDo: string | null) =>
  rest.rpc<{ id: string; xoa_luc: string }>("yeu_cau_xoa_hoc_sinh", { p_membership: membershipId, p_ly_do: lyDo });
export const huyYeuCauXoa = (rest: Rest, id: string) => rest.rpc<{ id: string; ma_hs_da_dung: boolean }>("huy_yeu_cau_xoa", { p_id: id });

/** Admin tìm học sinh của trường theo mã HS (RLS: chỉ admin trường đọc được dòng thành viên). */
export async function timHocSinh(rest: Rest, orgId: string, maHs: string): Promise<Kq<string>> {
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(maHs)) return { ok: false, data: null, errors: [{ code: "du_lieu_sai", params: {} }] };
  const r = await rest.select<{ id: string }>("membership",
    `org_id=eq.${orgId}&role=eq.student&student_code=eq.${encodeURIComponent(maHs)}&select=id&limit=1`);
  if (!r.ok) return { ok: false, data: null, errors: r.errors };
  const id = r.data?.[0]?.id;
  return id ? { ok: true, data: id, errors: [] } : { ok: false, data: null, errors: [{ code: "khong_tim_thay_hs", params: {} }] };
}
