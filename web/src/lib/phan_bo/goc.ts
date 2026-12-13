/**
 * SUA-F1 S6: gốc https://host của CHÍNH triển khai này, dùng để gọi hàm Python cùng triển khai (`/api/phan_bo/chay`).
 * Lấy từ biến môi trường do nền tảng đặt, KHÔNG BAO GIỜ từ header `Host` / `X-Forwarded-Host` của yêu cầu (kẻ gửi header tự chọn
 * máy chủ nhận token của admin). Thiếu cấu hình ở production -> null (đóng kín); chỉ ở dev mới dùng localhost.
 */
type Env = Record<string, string | undefined>;

const HOST = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*(:\d{1,5})?$/i;
const LOCAL = /^(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

export function gocHamPython(env: Env = process.env): string | null {
  const vercel = (env.VERCEL_URL ?? "").trim();
  if (vercel && vercel.length <= 253 && HOST.test(vercel) && !LOCAL.test(vercel)) return `https://${vercel}`;

  const site = (env.NEXT_PUBLIC_SITE_URL ?? "").trim();
  if (site) {
    try {
      const u = new URL(site);
      const local = LOCAL.test(u.host);
      if (!u.username && !u.password && HOST.test(u.host) && (u.protocol === "https:" || (local && env.NODE_ENV !== "production" && u.protocol === "http:"))) {
        return u.origin;
      }
    } catch {
      /* NEXT_PUBLIC_SITE_URL hỏng: coi như chưa cấu hình */
    }
  }
  if (env.NODE_ENV !== "production") {
    const cong = /^\d{2,5}$/.test(env.PORT ?? "") ? env.PORT : "3000";
    return `http://localhost:${cong}`;
  }
  return null;
}
