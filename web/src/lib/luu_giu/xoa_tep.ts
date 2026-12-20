/**
 * LT2: xoá trên Vercel Blob các tệp của học sinh đã bị xoá hẳn (hàng đợi `tep_cho_xoa`, chỉ vai máy chủ đọc).
 * Xoá trên Blob TRƯỚC, rồi mới gỡ khỏi hàng đợi: hỏng giữa chừng thì lần cron sau thử lại, không bao giờ mất dấu tệp.
 * Chỉ chạy khi `DON_DU_LIEU=1` (như LT1).
 */
import { batDon } from "./don";

export const TIEN_TO_MEDIA = "challenge-media/";
type Sql = <T>(text: string, params: unknown[]) => Promise<T[]>;
export type XoaBlob = (duong: string[]) => Promise<void>;
export type KetQuaXoaTep = { tep_da_xoa: number } | { bo_qua: true } | { tep_loi: true };

export async function xoaTepCho(sql: Sql, xoa: XoaBlob | null, env: Record<string, string | undefined>, toiDa = 100): Promise<KetQuaXoaTep> {
  if (!batDon(env) || !xoa) return { bo_qua: true };
  try {
    const [r] = await sql<{ ds: string[] }>("select public.lay_tep_cho_xoa($1) as ds", [toiDa]);
    const ds = (r?.ds ?? []).filter((p) => typeof p === "string" && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,100}$/.test(p));
    if (ds.length === 0) return { tep_da_xoa: 0 };
    await xoa(ds.map((p) => TIEN_TO_MEDIA + p));
    const [n] = await sql<{ n: number }>("select public.da_xoa_tep($1::text[]) as n", [ds]);
    return { tep_da_xoa: Number(n?.n ?? 0) };
  } catch {
    return { tep_loi: true };
  }
}
