"use server";
import { redirect } from "next/navigation";
import { getPathname } from "@/i18n/navigation";
import { LOCALES, type Locale } from "@/i18n/config";
import { layPhien } from "@/lib/auth/phien";
import { UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { goiYSlug, guiDon, kiemDon, rutDon } from "@/lib/truong/dang_ky";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : "");

function boi(f: FormData) {
  const raw = chuoi(f, "locale").trim();
  const locale: Locale = (LOCALES as readonly string[]).includes(raw) ? (raw as Locale) : LOCALES[0];
  return { trang: getPathname({ href: "/register-school", locale }), signIn: getPathname({ href: "/sign-in", locale }) };
}

/** D7: gửi đơn đăng ký trường. Hàm SQL kiểm mỗi người một đơn đang chờ, đường dẫn chưa dùng, báo quản trị nền tảng. */
export async function guiDonAction(f: FormData) {
  const { trang, signIn } = boi(f);
  const d = {
    ten: chuoi(f, "ten"), slug: chuoi(f, "slug").trim() || goiYSlug(chuoi(f, "ten")), tinh: chuoi(f, "tinh"), chucVu: chuoi(f, "chuc_vu"),
    soHs: Number(chuoi(f, "so_hs")), ghiChu: chuoi(f, "ghi_chu"),
  };
  const loi = kiemDon(d);
  if (loi) redirect(urlVoiFlash(trang, { loi: { code: loi, params: {} } }));
  const p = await layPhien();
  if ("loi" in p) redirect(signIn);
  const r = await guiDon(p.rest, d);
  redirect(r.ok ? urlVoiFlash(trang, { ok: "daGuiDonTruong" }) : urlVoiFlash(trang, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

/** D7: người nộp rút đơn đang chờ. */
export async function rutDonAction(f: FormData) {
  const { trang, signIn } = boi(f);
  const id = chuoi(f, "id").trim();
  if (!UUID.test(id)) redirect(urlVoiFlash(trang, { loi: { code: "du_lieu_sai", params: {} } }));
  const p = await layPhien();
  if ("loi" in p) redirect(signIn);
  const r = await rutDon(p.rest, id);
  redirect(r.ok ? urlVoiFlash(trang, { ok: "daRutDonTruong" }) : urlVoiFlash(trang, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
