/**
 * MD1/MD4: phần THUẦN của mã đăng nhập cá nhân (không thư viện mật mã, không chỉ-máy-chủ), dùng được ở trình duyệt để báo
 * "gõ sai" trước khi gửi. Sinh mã và băm vẫn chỉ ở máy chủ (`ma.ts`).
 */
import { giaiMaMot } from "../bao_mat/giai_ma";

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
  if (m) s = giaiMaMot(m[1]);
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
