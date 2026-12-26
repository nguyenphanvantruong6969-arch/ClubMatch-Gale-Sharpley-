"use server";

import { getPathname } from "@/i18n/navigation";
import { redirect } from "next/navigation";
import { LOCALES, type Locale } from "@/i18n/config";
import { layPhien } from "@/lib/auth/phien";
import { thamGia } from "@/lib/thanh_vien/du_lieu";

/**
 * AV1 (ASVS 3.5.3): người đã đăng nhập mà chưa thuộc trường nào nhận dòng danh sách của email đã xác minh (A7).
 * Gửi bằng POST. Không nhận được gì thì đánh dấu `da_nhan=1` để trang không gửi lại.
 */
export async function nhanDanhSachAction(f: FormData) {
  const raw = String(f.get("locale") ?? "");
  const locale: Locale = (LOCALES as readonly string[]).includes(raw) ? (raw as Locale) : LOCALES[0];
  const trang = getPathname({ href: "/sign-in", locale });
  const p = await layPhien();
  if ("loi" in p) redirect(trang);
  const r = await thamGia(p.rest, null);
  const vao = r.ok && (r.data?.vao ?? []).some((v) => v.status === "active");
  redirect(vao ? trang : `${trang}?da_nhan=1`);
}
