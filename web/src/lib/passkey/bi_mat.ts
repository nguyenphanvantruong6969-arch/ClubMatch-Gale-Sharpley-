import { createHash, createHmac, hkdfSync, randomInt } from "node:crypto";

/**
 * PK1: bằng chứng của một phiên = HMAC(khoá dẫn xuất, cookie phiên). Chỉ máy chủ tính được; không bao giờ xuống
 * trình duyệt, nhật ký hay thông báo lỗi. CSDL chỉ giữ SHA-256 của nó.
 */
export function bangChung(cookiePhien: string, biMat: string): string {
  const khoa = Buffer.from(hkdfSync("sha256", biMat, "", "clubmatch/pk1/bang-chung", 32));
  return createHmac("sha256", khoa).update(cookiePhien).digest("base64url");
}

export const sha256Hex = (s: string): string => createHash("sha256").update(s).digest("hex");

/** Bảng chữ Crockford: không có I, L, O, U nên chép tay không nhầm. */
const CHU = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const SO_MA = 10;
const DAI_MA = 16; // 80 bit

/** Một mã 80 bit, viết thành bốn nhóm: mã khôi phục và mã đăng ký dùng chung một dạng. */
export function taoMotMa(): string {
  const s = Array.from({ length: DAI_MA }, () => CHU[randomInt(CHU.length)]).join("");
  return s.match(/.{4}/g)!.join("-");
}
export const taoMaDuPhong = (): string[] => Array.from({ length: SO_MA }, taoMotMa);

/** Bỏ gạch, khoảng trắng, đổi chữ dễ nhầm; sai độ dài thì null. */
export function chuanMa(ma: string): string | null {
  const s = ma.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  return s.length === DAI_MA && [...s].every((c) => CHU.includes(c)) ? s : null;
}

/** Băm kèm người dùng: hai người trùng mã cũng khác băm. */
export const bamMaDuPhong = (uid: string, maChuan: string): string => sha256Hex(`${uid}:${maChuan}`);
