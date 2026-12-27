import "server-only";
import { headers } from "next/headers";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";

/** Phiên đang bị giữ ở bước hai: sang trang xác nhận, nhớ đường đang mở (`x-duong` do proxy ghi). */
export async function toiTrangXacNhan(locale: Locale): Promise<never> {
  const ve = (await headers()).get("x-duong") ?? "";
  return redirect({ href: { pathname: "/confirm", query: ve ? { ve } : {} }, locale });
}
