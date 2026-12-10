/** Mã lỗi `{code, params}` -> câu chữ qua messages `hocKy.loi.*` (cả vi và en). Hàm thuần: test truyền bộ dịch giả. */
import type { Loi } from "../supabase/rest";

export type Dich = (khoa: string, tham?: Record<string, string | number>) => string;

/** Mã lạ không có trong messages vẫn ra một câu chung, không bao giờ ra mã trần hay `undefined`. */
export function moTaLoi(t: Dich, l: Loi, coMa: (khoa: string) => boolean): string {
  const khoa = `loi.${l.code}`;
  return coMa(khoa) ? t(khoa, l.params) : t("loi.loi_chung");
}

/** Mã giai đoạn -> nhãn (messages `hocKy.giaiDoan.*`). */
export const nhanGiaiDoan = (t: Dich, g: string) => t(`giaiDoan.${g}`);
