import type { Portal } from "./portal";
import { hrefCong } from "@/lib/portal/dieu_huong";
import { PATHNAMES } from "@/i18n/routes";

/**
 * Đường tới trang riêng của người dùng theo ngôn ngữ (vi không có tiền tố, en có `/en`).
 * Chưa thuộc trường nào thì về trang đăng nhập, nơi đã có lời giải thích "chưa thuộc trường".
 */
export function trangCuaToi(locale: "vi" | "en", portal: Portal | null): string {
  if (!portal) return hrefCong(locale, PATHNAMES["/sign-in"][locale]);
  if (portal.route === "/super") return hrefCong(locale, "/super");
  if (portal.route === "/parent") return hrefCong(locale, PATHNAMES["/parent"][locale]);
  return hrefCong(locale, portal.route.replace("[org]", portal.org));
}

export type TrangThai = { dangNhap: false } | { dangNhap: true; trang: string };

/** Chỉ tin một đường dẫn trong site (bắt đầu bằng một dấu `/`), còn lại coi như chưa đăng nhập. */
export function docTrangThai(b: unknown): TrangThai {
  if (b && typeof b === "object" && (b as { dangNhap?: unknown }).dangNhap === true) {
    const trang = (b as { trang?: unknown }).trang;
    if (typeof trang === "string" && /^\/(?![/\\])/.test(trang)) return { dangNhap: true, trang };
  }
  return { dangNhap: false };
}
