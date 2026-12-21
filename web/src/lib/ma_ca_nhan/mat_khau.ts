import "server-only";
import { randomBytes, scrypt } from "node:crypto";

/**
 * MD4: băm mật khẩu đúng định dạng Better Auth (Neon Auth), để tạo / đổi mật khẩu người dùng bóng bằng SQL
 * (docs/ke_hoach/MD4A_KET_QUA.md, kết quả 6). `salt` = 16 byte hex; khoá = scrypt(mật khẩu NFKC, salt dạng chuỗi,
 * N 16384, r 16, p 1, 64 byte); lưu "<salt>:<khoá hex>". Bất đồng bộ để không chặn luồng chính (~50 ms).
 */
export function bamMatKhauBetterAuth(matKhau: string, salt = randomBytes(16).toString("hex")): Promise<string> {
  return new Promise((ok, loi) =>
    scrypt(matKhau.normalize("NFKC"), salt, 64, { N: 16384, r: 16, p: 1, maxmem: 128 * 16384 * 16 * 2 }, (e, khoa) =>
      e ? loi(e) : ok(`${salt}:${khoa.toString("hex")}`)),
  );
}
