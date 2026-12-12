import type { Rest } from "@/lib/db/rest";

/** A6: một dòng duy nhất trong `app_setting`. Người đã đăng nhập đọc được; chỉ PA đổi qua hàm `dat_che_do_chi_doc`. */
export interface CheDo { read_only: boolean; read_only_reason: string | null; read_only_since: string | null }

export const LY_DO_TOI_DA = 300;

export const docCheDo = async (rest: Rest): Promise<CheDo | null> => {
  const r = await rest.select<CheDo>("app_setting", "select=read_only,read_only_reason,read_only_since&limit=1");
  return r.ok ? (r.data?.[0] ?? null) : null;
};

/** Lý do hiển thị cho mọi người: bỏ khoảng trắng thừa, rỗng là không có. `null` nghĩa là quá dài. */
export function chuanHoaLyDo(s: string): string | null | "" {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length > LY_DO_TOI_DA) return null;
  return t;
}
