import "server-only";
import { neon } from "@neondatabase/serverless";
import { HAN_CHO_MS } from "../bao_mat/han_cho";

/**
 * Cửa máy chủ BỎ QUA RLS (C3, thay client service role của Supabase). Chỉ tệp máy chủ (`server-only`: nhập từ thành phần
 * client thì bản dựng hỏng). Nối thẳng Postgres của Neon qua HTTPS bằng `DATABASE_URL` (tích hợp Neon của Vercel tự đặt),
 * và mỗi truy vấn chạy trong giao dịch riêng dưới vai `service_role` (C1), nên chỉ có đúng các quyền migration cấp cho vai
 * đó, không phải quyền chủ CSDL. Dùng cho vài việc RLS cố ý cấm (đáp án) và luôn kiểm danh tính người gọi trước.
 * Câu SQL luôn có tham số `$1…`; không bao giờ ghép chuỗi từ dữ liệu người dùng.
 */
export type SqlDichVu = <T>(text: string, params: unknown[]) => Promise<T[]>;

export function sqlDichVu(env: Record<string, string | undefined> = process.env): SqlDichVu {
  const url = env.DATABASE_URL ?? "";
  if (!/^postgres(ql)?:\/\//.test(url)) throw new Error("DATABASE_URL is not configured");
  const sql = neon(url);
  return async <T>(text: string, params: unknown[]) => {
    const [, rows] = await sql.transaction([sql.query("set local role service_role"), sql.query(text, params)], {
      fetchOptions: { signal: AbortSignal.timeout(HAN_CHO_MS.duLieu) },
    });
    return rows as T[];
  };
}
