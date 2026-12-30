"use server";

import { randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { dongPhienCu, tokenPhien } from "@/lib/auth/dong_phien_cu";
import { neonAuth } from "@/lib/auth/neon";
import { fail, type ActionResult } from "@/lib/auth/result";
import { verifyTurnstile } from "@/lib/auth/turnstile";
import { ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";
import { sqlDichVu } from "@/lib/db/admin";
import { COOKIE_GOI_Y_GAN, COOKIE_SU_KIEN_VAO, COOKIE_THIET_BI, docCookieVao, xoaCookieVao } from "@/lib/ma_ca_nhan/cookie";
import { docPepper } from "@/lib/ma_ca_nhan/phat";
import { bamMatKhauBetterAuth } from "@/lib/ma_ca_nhan/mat_khau";
import { vaoBangMaFlow, type KetQuaVao } from "@/lib/ma_ca_nhan/vao";
import { hrefCong } from "@/lib/portal/dieu_huong";
import { duongQuayLai } from "@/lib/portal/quay_lai";


type Neon = { signIn: { email(a: { email: string; password: string }): Promise<{ error: { status?: number; code?: string; message?: string } | null }> } };

export async function vaoBangMa(_prev: ActionResult<KetQuaVao> | null, fd: FormData): Promise<ActionResult<KetQuaVao>> {
  const locale = fd.get("locale") === "en" ? "en" : "vi";
  const auth = neonAuth() as unknown as Neon | null;
  if (!auth) return fail("vao.chua_cau_hinh");
  let sql;
  try {
    sql = sqlDichVu();
  } catch {
    return fail("vao.chua_cau_hinh");
  }
  const h = await headers();
  // Vercel đặt x-vercel-forwarded-for (không do người dùng ghi đè); dự phòng x-forwarded-for / x-real-ip.
  const ip = h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || h.get("x-forwarded-for")?.split(",")[0]?.trim()
    || h.get("x-real-ip") || null;
  const store = await cookies();
  const thietBi = docCookieVao(store, COOKIE_THIET_BI) ?? "";
  const thietBiMoi = !/^[0-9a-f]{32}$/.test(thietBi);
  const p = docPepper();
  const token = typeof fd.get("cf-turnstile-response") === "string" ? (fd.get("cf-turnstile-response") as string) : null;
  let kq: ActionResult<KetQuaVao>;
  const phienCu = await tokenPhien();
  try {
    kq = await vaoBangMaFlow({ ma: fd.get("ma"), ip, captchaToken: token, thietBiMoi }, {
      pepper: p?.pepper ?? null,
      gioiHan: async (k) => (await sql<{ g: { chan: boolean; can_xac_minh: boolean } }>("select app.md4_gioi_han($1) as g", [k]))[0].g,
      ghiThatBai: async (k) => {
        await sql("select app.md4_ghi_that_bai($1)", [k]);
      },
      vao: async (bam, k, mk, moi, xm) =>
        (await sql<{ kq: never }>("select app.md4_vao(decode($1, 'hex'), $2, $3, $4, $5) as kq", [bam, k, mk, moi, xm]))[0].kq,
      bamMatKhau: bamMatKhauBetterAuth,
      dangNhap: (email, password) => auth.signIn.email({ email, password }),
      xacMinh: (t) => verifyTurnstile(t, { remoteIp: ip ?? undefined }),
    });
  } catch {
    kq = fail("vao.loi_chung");
  }
  // AV2 (ASVS 16.3.1): chỉ kết quả và mã lý do; không bao giờ mã người dùng gõ, email hay IP. Lần thành công ghi vai và cổng.
  ghiSuKien("dang_nhap_ma_ca_nhan", kq.ok ? "thanh_cong" : "that_bai", {
    duong: "/vao", ...(kq.ok ? { cach: kq.data.vai === "student" ? "ma_hoc_sinh" : "ma_giao_vien" } : { lyDo: kq.errors[0]?.code }),
  });
  if (!kq.ok) return kq;
  await dongPhienCu(phienCu, await tokenPhien()); // ASVS 7.2.4
  const nam = 400 * 86_400;
  // Máy đã biết mà còn giữ tên cũ thì chuyển giá trị sang tên mới.
  if (thietBiMoi || !store.get(COOKIE_THIET_BI)) {
    xoaCookieVao(store, COOKIE_THIET_BI);
    store.set(COOKIE_THIET_BI, thietBiMoi ? randomBytes(16).toString("hex") : thietBi, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: nam });
  }
  if (kq.data.lan_dau_ma) store.set(COOKIE_GOI_Y_GAN, "1", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 3600 });
  if (kq.data.vai === "student") store.set(COOKIE_SU_KIEN_VAO, "1", { httpOnly: false, secure: true, sameSite: "lax", path: "/", maxAge: 600 });
  const goc = hrefCong(locale, `/${kq.data.vai === "student" ? "s" : "t"}/${kq.data.org}`);
  const ve = duongQuayLai(fd.get("ve"));
  redirect(ve && (ve === goc || ve.startsWith(`${goc}/`)) ? ve : goc);
}
