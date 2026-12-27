"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SITE_URL } from "@/i18n/config";
import { neonAuthEnv } from "@/lib/auth/neon";
import { safeNextPath } from "@/lib/auth/safe-next";
import { chanPhienCu } from "@/lib/auth/vua_dang_nhap";
import { PHUT_VUA_DANG_NHAP } from "@/lib/auth/phien_mo";
import { COOKIE_GAN_LOI, COOKIE_GOI_Y_GAN, xoaCookieVao } from "@/lib/ma_ca_nhan/cookie";
import { lienKetGoogle } from "@/lib/ma_ca_nhan/gan";
import { cookieNeonAuth } from "@/lib/bao_mat/header_ra";

const ve = (fd: FormData) => safeNextPath(typeof fd.get("ve") === "string" ? (fd.get("ve") as string) : null, "/");

/** MD5: "Để sau": tắt gợi ý (mã vẫn dùng như thường). */
export async function boQuaGan(fd: FormData) {
  const store = await cookies();
  xoaCookieVao(store, COOKIE_GOI_Y_GAN);
  xoaCookieVao(store, COOKIE_GAN_LOI);
  redirect(ve(fd));
}

/** MD5: gắn Google -> sang Google; về lại trang cũ qua /api/auth/callback. Không được thì quay lại kèm thông báo. */
export async function ganGoogle(fd: FormData) {
  const store = await cookies();
  const env = neonAuthEnv();
  const quay = ve(fd);
  const baoLoi = (code: "gan_chua_san_sang" | "gan_that_bai" | "gan_can_dang_nhap_lai"): never => {
    store.set(COOKIE_GAN_LOI, code, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 120 });
    redirect(quay);
  };
  xoaCookieVao(store, COOKIE_GAN_LOI);
  if (!env) return baoLoi("gan_chua_san_sang");
  // AV2 (ASVS 7.5.1): thêm một cách đăng nhập thì phải vừa đăng nhập. Gợi ý được giữ thêm để còn thấy sau khi vào lại.
  const cu = await chanPhienCu("/vao", PHUT_VUA_DANG_NHAP);
  if (cu) {
    if (cu.code === "can_dang_nhap_lai") store.set(COOKIE_GOI_Y_GAN, "1", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 3600 });
    return baoLoi(cu.code === "can_dang_nhap_lai" ? "gan_can_dang_nhap_lai" : "gan_that_bai");
  }
  const goc = (process.env.NEXT_PUBLIC_SITE_URL ?? SITE_URL).replace(/\/+$/, "");
  const cookie = cookieNeonAuth(store.getAll());
  if (cookie === null) return baoLoi("gan_that_bai");
  const kq = await lienKetGoogle({
    baseUrl: env.baseUrl,
    cookie,
    origin: goc,
    callbackURL: `${goc}/api/auth/callback?cach=google&next=${encodeURIComponent(quay)}`,
  });
  if ("loi" in kq) return baoLoi(kq.loi === "khong_ho_tro" ? "gan_chua_san_sang" : "gan_that_bai");
  xoaCookieVao(store, COOKIE_GOI_Y_GAN);
  store.set(COOKIE_GOI_Y_GAN, "cho", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 });
  redirect(kq.url);
}
