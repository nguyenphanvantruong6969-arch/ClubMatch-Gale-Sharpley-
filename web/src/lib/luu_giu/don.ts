/**
 * LT1: dọn dữ liệu TẠM hết hạn (bảng thời hạn ở migration `20261220100000_lt1_luu_giu.sql`).
 * Chỉ xoá khi `DON_DU_LIEU=1`; mặc định giữ hành vi cũ (không gọi gì). Lỗi khi dọn không làm hỏng việc gửi nhắc.
 */
export type KetQuaDon = { da_don: Record<string, number> } | { bo_qua: true } | { don_loi: true };

type Sql = <T>(text: string, params: unknown[]) => Promise<T[]>;

export function batDon(env: Record<string, string | undefined>): boolean {
  return env.DON_DU_LIEU === "1";
}

export async function donNeuBat(sql: Sql, env: Record<string, string | undefined>): Promise<KetQuaDon> {
  if (!batDon(env)) return { bo_qua: true };
  try {
    const [r] = await sql<{ kq: { ok?: boolean; data?: { so_dong?: Record<string, number> } } }>(
      "select public.don_du_lieu_het_han(false) as kq", [],
    );
    if (!r?.kq?.ok || !r.kq.data?.so_dong) return { don_loi: true };
    return { da_don: r.kq.data.so_dong };
  } catch {
    return { don_loi: true };
  }
}
