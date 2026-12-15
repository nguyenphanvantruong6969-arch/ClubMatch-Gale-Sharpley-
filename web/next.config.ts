import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** UI12: header bảo mật cơ bản cho mọi trang (không chặn Turnstile hay PostHog: chỉ cấm trang BỊ nhúng vào nơi khác). */
const BAO_MAT = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: BAO_MAT },
      // BS5: service worker và quy tắc của nó luôn được kiểm tra lại (không lưu ở CDN/trình duyệt) để bản mới có hiệu lực ngay.
      { source: "/:sw(sw.js|sw-quy-tac.js)", headers: [{ key: "Cache-Control", value: "no-cache, max-age=0" }, { key: "Service-Worker-Allowed", value: "/" }] },
      { source: "/offline.html", headers: [{ key: "Cache-Control", value: "no-cache, max-age=0" }] },
      // Biểu tượng ứng dụng hiếm khi đổi: lưu 7 ngày ở trình duyệt và CDN.
      { source: "/:icon(icon-192.png|icon-512.png|icon-maskable-512.png)", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] },
    ];
  },
};

export default withNextIntl(nextConfig);
