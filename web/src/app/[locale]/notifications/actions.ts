"use server";
import { redirect } from "next/navigation";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";
import { layPhien } from "@/lib/auth/phien";
import { danhDauDaDoc } from "@/lib/thong_bao/du_lieu";
import { veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/notifications";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : "");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** B2: đánh dấu đã đọc một thông báo hoặc tất cả. Hàm SQL chỉ chạm thông báo của chính người gọi. */
export async function daDocAction(f: FormData) {
  const locale = chuoi(f, "locale").trim();
  if (!/^[a-z]{2}$/.test(locale)) redirect(veTrangDau(DUONG));
  const trang = getPathname({ href: "/notifications", locale: locale as Locale });
  const id = chuoi(f, "id").trim();
  const p = await layPhien();
  if ("loi" in p) redirect(getPathname({ href: "/sign-in", locale: locale as Locale }));
  const r = await danhDauDaDoc(p.rest, UUID.test(id) ? id : null);
  redirect(r.ok ? trang : `${trang}?loi=${encodeURIComponent(r.errors[0]?.code ?? "loi_chung")}`);
}
