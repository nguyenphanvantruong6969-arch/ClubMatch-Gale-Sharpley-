"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getPathname } from "@/i18n/navigation";
import { LOCALES, type Locale } from "@/i18n/config";
import { layPhien } from "@/lib/auth/phien";
import { chuanHoaMaMoi, COOKIE_MA, thamGia, xoaMaNho } from "@/lib/thanh_vien/du_lieu";
import { loiDauVao } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/join";

function boi(f: FormData) {
  const raw = String(f.get("locale") ?? "");
  const locale: Locale = (LOCALES as readonly string[]).includes(raw) ? (raw as Locale) : LOCALES[0];
  return { locale, join: getPathname({ href: "/join", locale }), signIn: getPathname({ href: "/sign-in", locale }) };
}

/** Chưa đăng nhập: nhớ mã mời 1 giờ (cookie httpOnly) rồi sang đăng nhập; trang đăng nhập đưa người dùng quay lại đây. */
export async function nhoMaRoiDangNhap(f: FormData) {
  const { signIn } = boi(f);
  const ma = chuanHoaMaMoi(String(f.get("ma") ?? ""));
  if (ma) (await cookies()).set(COOKIE_MA, ma, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 3600, path: "/" });
  redirect(signIn);
}

/** AV1: trang Tham gia đã điền mã đã nhớ vào ô thì bỏ cookie. Chỉ khi đã đăng nhập, để mã còn qua được lượt đăng nhập. */
export async function quenMaNhoAction() {
  if ("loi" in (await layPhien())) return;
  xoaMaNho(await cookies());
}

/** A7: dùng mã mời. Vào thẳng thì về trang đăng nhập (trang đó đưa vào đúng cổng); chờ duyệt thì báo ở trang này. */
export async function thamGiaAction(f: FormData) {
  const { join, signIn } = boi(f);
  const tho = String(f.get("ma") ?? "");
  const ma = chuanHoaMaMoi(tho);
  xoaMaNho(await cookies());
  if (!ma) redirect(`${join}?loi=${loiDauVao(DUONG, "ma_moi_sai").code}`);
  const p = await layPhien();
  if ("loi" in p) redirect(signIn);
  const r = await thamGia(p.rest, ma);
  if (!r.ok) redirect(`${join}?loi=${encodeURIComponent(r.errors[0]?.code ?? "loi_chung")}#ma=${ma}`);
  const vao = r.data?.vao?.[0];
  if (vao?.status === "active") redirect(signIn);
  redirect(`${join}?trang_thai=cho`);
}
