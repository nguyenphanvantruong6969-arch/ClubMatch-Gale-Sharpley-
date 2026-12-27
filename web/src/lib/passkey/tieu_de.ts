import { cookies } from "next/headers";
import { bangChung } from "./bi_mat";

/** Tên tiêu đề mang bằng chứng bước hai (app.uid() đọc nó). */
export const TIEU_DE_BUOC_HAI = "x-cm-buoc-hai";

/**
 * Tiêu đề bằng chứng của phiên đang dùng, để gắn vào MỌI lời gọi mang token của người dùng (Data API, hàm Python). Rỗng khi
 * không có phiên hoặc không ở trong một yêu cầu. Gắn cả khi `PASSKEY_BAT` tắt: việc đòi hay không do CSDL quyết, nên
 * tắt biến không được làm cán bộ của trường đã bật bị kẹt. Chỉ chạy ở máy chủ.
 */
export async function tieuDeBuocHai(): Promise<Record<string, string>> {
  try {
    // Nạp động: thư viện đăng nhập không đi theo `db/rest.ts` vào những nơi không cần nó.
    const { COOKIE_PHIEN, neonAuthEnv } = await import("../auth/neon");
    const env = neonAuthEnv();
    const cookiePhien = env ? (await cookies()).get(COOKIE_PHIEN)?.value : undefined;
    return env && cookiePhien ? { [TIEU_DE_BUOC_HAI]: bangChung(cookiePhien, env.secret) } : {};
  } catch {
    return {};
  }
}
