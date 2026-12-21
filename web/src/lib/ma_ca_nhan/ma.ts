import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { BANG_CHU, chuanHoa, kyTuKiemTra, SO_KY_TU_NGAU_NHIEN } from "./ma_chung";

export { BANG_CHU, chuanHoa, dinhDang, DO_DAI, kiemMa, kyTuKiemTra, SO_KY_TU_NGAU_NHIEN, type KiemMa } from "./ma_chung";

/**
 * MD1: mã đăng nhập cá nhân (docs/ke_hoach/MD_MA_DANG_NHAP_KIEN_TRUC.md).
 *
 * Dạng hiển thị `K7QM-3XPD-9RTA-WF2C`: 15 ký tự ngẫu nhiên Crockford Base32 (75 bit từ CSPRNG) + 1 ký tự kiểm tra
 * Luhn mod 32. Ký tự kiểm tra bắt MỌI lỗi gõ sai một ký tự và mọi lỗi đổi chỗ hai ký tự kề nhau (trừ cặp hiếm), nên
 * báo "gõ sai" ngay trên trình duyệt mà không cần hỏi CSDL. Không có I, L, O, U; khi đọc, O→0, I/L→1 (người đọc nhầm).
 * CSDL chỉ lưu `bamMa` (HMAC-SHA256 với pepper trong biến môi trường): lộ CSDL cũng không dùng được mã.
 */
/** Sinh một mã mới. `ngauNhien` chỉ để test truyền nguồn cố định. */
export function taoMa(ngauNhien: (n: number) => Uint8Array = (n) => randomBytes(n)): string {
  // 15 ký tự × 5 bit = 75 bit: lấy 10 byte (80 bit) rồi dùng 75 bit đầu, không thiên lệch vì 32 là lũy thừa của 2.
  const b = ngauNhien(10);
  let bit = 0n;
  for (const x of b) bit = (bit << 8n) | BigInt(x);
  bit >>= 5n;
  let than = "";
  for (let i = 0; i < SO_KY_TU_NGAU_NHIEN; i++) {
    than = BANG_CHU[Number(bit & 31n)] + than;
    bit >>= 5n;
  }
  return than + kyTuKiemTra(than);
}

/** HMAC-SHA256(pepper, mã chuẩn) dạng hex — giá trị DUY NHẤT được lưu và tra trong CSDL. */
export function bamMa(ma: string, pepper: string): string {
  if (!pepper || pepper.length < 32) throw new Error("pepper_qua_ngan");
  return createHmac("sha256", pepper).update(chuanHoa(ma), "utf8").digest("hex");
}

/** So hai bản băm trong thời gian hằng (khỏi lộ qua thời gian phản hồi). */
export function bamBang(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}

/** 4 ký tự cuối để admin đối chiếu khi cấp lại (không đủ để đoán mã). */
export function goiY(ma: string): string {
  return "…" + chuanHoa(ma).slice(-4);
}
