import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * MD1: mã đăng nhập cá nhân (docs/ke_hoach/MD_MA_DANG_NHAP_KIEN_TRUC.md).
 *
 * Dạng hiển thị `K7QM-3XPD-9RTA-WF2C`: 15 ký tự ngẫu nhiên Crockford Base32 (75 bit từ CSPRNG) + 1 ký tự kiểm tra
 * Luhn mod 32. Ký tự kiểm tra bắt MỌI lỗi gõ sai một ký tự và mọi lỗi đổi chỗ hai ký tự kề nhau (trừ cặp hiếm), nên
 * báo "gõ sai" ngay trên trình duyệt mà không cần hỏi CSDL. Không có I, L, O, U; khi đọc, O→0, I/L→1 (người đọc nhầm).
 * CSDL chỉ lưu `bamMa` (HMAC-SHA256 với pepper trong biến môi trường): lộ CSDL cũng không dùng được mã.
 */
export const BANG_CHU = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const SO_KY_TU_NGAU_NHIEN = 15;
export const DO_DAI = SO_KY_TU_NGAU_NHIEN + 1;
const N = BANG_CHU.length; // 32

const viTri = (c: string): number => BANG_CHU.indexOf(c);

/** Ký tự kiểm tra Luhn mod N cho chuỗi đã chuẩn hoá (không gồm ký tự kiểm tra). */
export function kyTuKiemTra(than: string): string {
  let tong = 0;
  let nhan = 2;
  for (let i = than.length - 1; i >= 0; i--) {
    let v = viTri(than[i]) * nhan;
    v = Math.floor(v / N) + (v % N);
    tong += v;
    nhan = nhan === 2 ? 1 : 2;
  }
  return BANG_CHU[(N - (tong % N)) % N];
}

/** Chuỗi người gõ/dán (có thể có gạch, cách, chữ thường, cả đường dẫn `…#ma=…` hay `…?ma=…`) -> dạng chuẩn 16 ký tự, hoặc chuỗi rỗng. */
export function chuanHoa(vao: string): string {
  let s = String(vao ?? "");
  const m = s.match(/[#?&]ma=([^&#\s]+)/i);
  if (m) s = decodeURIComponent(m[1]);
  return s
    .toUpperCase()
    .replace(/[\s\-_.]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
}

export type KiemMa = { ok: true; ma: string } | { ok: false; ly_do: "rong" | "ky_tu_la" | "thieu" | "thua" | "go_sai" };

/** Kiểm dạng + ký tự kiểm tra, không đụng CSDL. */
export function kiemMa(vao: string): KiemMa {
  const s = chuanHoa(vao);
  if (!s) return { ok: false, ly_do: "rong" };
  if ([...s].some((c) => viTri(c) < 0)) return { ok: false, ly_do: "ky_tu_la" };
  if (s.length < DO_DAI) return { ok: false, ly_do: "thieu" };
  if (s.length > DO_DAI) return { ok: false, ly_do: "thua" };
  if (kyTuKiemTra(s.slice(0, -1)) !== s[DO_DAI - 1]) return { ok: false, ly_do: "go_sai" };
  return { ok: true, ma: s };
}

/** Dạng đọc cho người: bốn nhóm bốn ký tự nối bằng gạch. */
export function dinhDang(ma: string): string {
  return (chuanHoa(ma).match(/.{1,4}/g) ?? []).join("-");
}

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
