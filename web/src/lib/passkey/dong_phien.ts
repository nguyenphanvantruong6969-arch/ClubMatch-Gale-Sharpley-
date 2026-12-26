import "server-only";
import { passkeyBat } from "./cau_hinh";

/**
 * Phiên bị đóng thì bản ghi bước hai của nó cũng bỏ: một phiên (theo token), hoặc mọi phiên khác khi không truyền token.
 * Biến chung tắt thì không làm gì. Lỗi ở đây không chặn việc đóng phiên (phiên đã đóng thì bằng chứng cũng hết dùng được).
 */
export async function boBuocHai(token?: string): Promise<void> {
  if (!passkeyBat()) return;
  try {
    const [{ nguCanhPasskey }, pk] = await Promise.all([import("./phien"), import("./xu_ly")]);
    const c = await nguCanhPasskey();
    if (c) await (token ? pk.dongPhien(c, token) : pk.dongPhienKhac(c));
  } catch {
    // Đã nêu ở trên.
  }
}
