import "server-only";
import { cache } from "react";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";
import { layPhien } from "@/lib/auth/phien";
import { thieuDongY, truyVanDongY } from "./phien_ban";

/**
 * Cổng đồng ý (A5): người đã đăng nhập mà chưa đồng ý điều khoản và chính sách quyền riêng tư ở phiên bản hiện tại
 * thì vào cổng nào cũng bị đưa sang trang /dong-y trước. Không đăng nhập: để trang tự xử lý (thường là chuyển sang đăng nhập).
 * Lỗi đọc dữ liệu: cho qua, vì đây là bước thông báo chứ không phải ranh giới quyền (RLS mới là ranh giới).
 * PX29: một lần mỗi yêu cầu (React `cache`); khung cổng và từng trang cùng chờ một lần soát này.
 */
export const chanChuaDongY = cache(async (locale: Locale): Promise<void> => {
  const p = await layPhien();
  if ("loi" in p) return;
  const r = await p.rest.select<{ kind: string; version: string }>("consent", truyVanDongY(p.uid));
  if (r.ok && thieuDongY(r.data ?? []).length > 0) redirect({ href: "/consent", locale });
});
