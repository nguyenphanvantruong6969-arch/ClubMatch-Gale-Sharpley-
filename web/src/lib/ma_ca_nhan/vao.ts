import "server-only";
import { createHmac } from "node:crypto";
import type { ActionResult } from "@/lib/auth/result";
import { fail, ok } from "@/lib/auth/result";
import { bamMa, chuanHoa, kiemMa } from "./ma";

/**
 * MD4: luồng "vào bằng mã" (thuần, test truyền bản giả). Thứ tự: giới hạn tần suất (Postgres) -> Turnstile khi vượt
 * ngưỡng -> kiểm dạng mã (sai dạng vẫn tính một lần sai) -> tra mã + tạo/nhận người dùng bóng (một lệnh SQL) ->
 * đăng nhập Neon Auth bằng email bóng + mã -> cổng đúng vai. Không log, không gửi mã đi đâu ngoài Neon Auth.
 */
export type KetQuaVao = { email: string; vai: "student" | "club_staff"; org: string; tai_khoan_moi: boolean; lan_dau_ma: boolean };
type JsonKq<T> = { ok: boolean; data: T | null; errors: Array<{ code: string; params?: Record<string, string | number> }> };

export interface DepsVao {
  pepper: string | null;
  gioiHan: (ip: string) => Promise<{ chan: boolean; can_xac_minh: boolean }>;
  ghiThatBai: (ip: string) => Promise<void>;
  vao: (bamHex: string, ip: string, matKhauBam: string, thietBiMoi: boolean, daXacMinh: boolean) => Promise<JsonKq<KetQuaVao>>;
  bamMatKhau: (ma: string) => Promise<string>;
  dangNhap: (email: string, matKhau: string) => Promise<{ error: { status?: number; code?: string; message?: string } | null }>;
  xacMinh: (token: string | null) => Promise<boolean>;
}

/**
 * Khoá giới hạn của một IP: IPv4 nguyên địa chỉ; IPv6 lấy khối /64 (một máy thường có cả khối /64, đổi địa chỉ trong khối
 * không được thêm lượt thử). Thiếu IP thì gộp chung "?".
 */
export function khoaIp(ip: string | null | undefined): string {
  const s = (ip ?? "").trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!s) return "?";
  if (!s.includes(":")) return s;
  if (/^::ffff:\d+\.\d+\.\d+\.\d+$/.test(s)) return s.slice(7);
  const [dau, cuoi] = s.split("::");
  const a = dau ? dau.split(":") : [];
  const b = cuoi !== undefined && cuoi !== "" ? cuoi.split(":") : [];
  const day = cuoi === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b];
  return day.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "") || "0").join(":") + "::/64";
}

/** IP chỉ đi vào CSDL dưới dạng HMAC (không lưu IP thật). */
export function bamIp(ip: string | null | undefined, pepper: string): string {
  return createHmac("sha256", pepper).update(`ip:${khoaIp(ip)}`).digest("hex").slice(0, 40);
}

const LOI_CSDL = new Set(["ma_sai", "can_xac_minh", "qua_nhieu_lan_thu", "da_co_tai_khoan", "truong_chua_hoat_dong", "khong_con_thanh_vien",
  "thu_lai_sau", "che_do_chi_doc"]);

export async function vaoBangMaFlow(
  input: { ma: unknown; ip: string | null; captchaToken: string | null; thietBiMoi: boolean },
  d: DepsVao,
): Promise<ActionResult<KetQuaVao>> {
  if (!d.pepper) return fail("vao.chua_cau_hinh");
  const ip = bamIp(input.ip, d.pepper);
  const gh = await d.gioiHan(ip);
  // Có token thì luôn kiểm (CSDL kiểm lại ngưỡng dưới khoá; yêu cầu song song có thể vừa vượt ngưỡng).
  const daXacMinh = input.captchaToken ? await d.xacMinh(input.captchaToken) : false;
  // GL9: IP đã quá ngưỡng sai chỉ được thử tiếp khi đã qua Turnstile, để một người không khoá cả trường chung IP.
  if (gh.chan && !daXacMinh) return fail("vao.qua_nhieu_lan_thu");
  if (gh.can_xac_minh && !daXacMinh) return fail("vao.can_xac_minh");
  const k = kiemMa(typeof input.ma === "string" ? input.ma.slice(0, 200) : "");
  if (!k.ok) {
    await d.ghiThatBai(ip);
    return fail(gh.chan ? "vao.qua_nhieu_lan_thu" : "vao.ma_go_sai");
  }
  const kq = await d.vao(bamMa(k.ma, d.pepper), ip, await d.bamMatKhau(k.ma), input.thietBiMoi, daXacMinh);
  if (!kq.ok || !kq.data) {
    const c = kq.errors[0]?.code ?? "";
    return fail(`vao.${LOI_CSDL.has(c) ? c : "loi_chung"}`);
  }
  const { error } = await d.dangNhap(kq.data.email, chuanHoa(k.ma));
  if (error) return fail(error.status === 429 ? "vao.thu_lai_sau" : "vao.loi_chung");
  return ok(kq.data);
}
