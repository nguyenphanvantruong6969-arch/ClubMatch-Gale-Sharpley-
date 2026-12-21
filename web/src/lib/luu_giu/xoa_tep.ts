/**
 * LT2: xoá trên Vercel Blob các tệp của học sinh đã bị xoá hẳn (hàng đợi `tep_cho_xoa`, chỉ vai máy chủ đọc).
 * Mục là một tệp (`<lượt>/<uuid>/<tên>`) hoặc cả thư mục một lượt làm (`<lượt>/`). Xoá trên Blob TRƯỚC, rồi mới gỡ khỏi
 * hàng đợi: hỏng giữa chừng thì lần cron sau thử lại, không bao giờ mất dấu tệp. Mục sai dạng bị gỡ (không chặn hàng đợi).
 * Chỉ chạy khi `DON_DU_LIEU=1` (như LT1).
 */
import { batDon } from "./don";

type Sql = <T>(text: string, params: unknown[]) => Promise<T[]>;
/** Nhận các mục tương đối với thư mục MEDIA của kho (`xoaBlobMedia` trong lib/media/kho.ts). */
export type XoaBlob = (muc: string[]) => Promise<void>;
export type KetQuaXoaTep = { tep_da_xoa: number; muc_sai?: number } | { bo_qua: true } | { tep_loi: true };

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const MUC = new RegExp(`^${UUID}/(${UUID}/[A-Za-z0-9._-]{1,100})?$`);
export const mucHopLe = (p: unknown): p is string => typeof p === "string" && MUC.test(p);

export async function xoaTepCho(sql: Sql, xoa: XoaBlob | null, env: Record<string, string | undefined>, toiDa = 100): Promise<KetQuaXoaTep> {
  if (!batDon(env) || !xoa) return { bo_qua: true };
  try {
    const [r] = await sql<{ ds: unknown[] }>("select public.lay_tep_cho_xoa($1) as ds", [toiDa]);
    const tat = r?.ds ?? [];
    const ds = tat.filter(mucHopLe);
    const sai = tat.filter((p): p is string => typeof p === "string" && !mucHopLe(p));
    if (ds.length) await xoa(ds);
    if (ds.length + sai.length === 0) return { tep_da_xoa: 0 };
    const [n] = await sql<{ n: number }>("select public.da_xoa_tep($1::text[]) as n", [[...ds, ...sai]]);
    return { tep_da_xoa: Math.max(0, Number(n?.n ?? 0) - sai.length), ...(sai.length ? { muc_sai: sai.length } : {}) };
  } catch {
    return { tep_loi: true };
  }
}
