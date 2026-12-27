import "server-only";
import { cookies } from "next/headers";
import { COOKIE_PHIEN, neonAuthEnv } from "../auth/neon";
import { emailTrongToken, idNguoiDung, layToken } from "../auth/phien";
import { sqlDichVu } from "../db/admin";
import { bangChung, sha256Hex } from "./bi_mat";
import { passkeyBat, rpTuMoiTruong } from "./cau_hinh";
import type { NguCanh } from "./xu_ly";

/**
 * Ngữ cảnh passkey của yêu cầu này; null khi biến chung tắt, chưa đăng nhập hoặc máy chủ thiếu cấu hình. Token do chính dịch
 * vụ đăng nhập cấp cho máy chủ trong yêu cầu này, nên `sub` của nó là người đang đăng nhập.
 */
export async function nguCanhPasskey(): Promise<NguCanh | null> {
  return passkeyBat() ? nguCanhXacNhan() : null;
}

/** Như trên nhưng không nhìn biến chung: chỉ dùng cho trang xác nhận, để tắt biến không làm ai bị kẹt. */
export async function nguCanhXacNhan(): Promise<NguCanh | null> {
  const env = neonAuthEnv();
  const token = await layToken();
  const uid = token ? idNguoiDung(token) : null;
  const cookiePhien = (await cookies()).get(COOKIE_PHIEN)?.value;
  if (!env || !token || !uid || !cookiePhien) return null;
  try {
    return {
      uid,
      email: emailTrongToken(token),
      phien: sha256Hex(bangChung(cookiePhien, env.secret)),
      // Cookie phiên là `<token>.<chữ ký>`. Bằng chứng dùng cả hai (người chỉ biết token không tính được).
      tokenBam: sha256Hex(cookiePhien.split(".")[0]),
      sql: sqlDichVu(),
      rp: rpTuMoiTruong(),
    };
  } catch {
    return null;
  }
}
