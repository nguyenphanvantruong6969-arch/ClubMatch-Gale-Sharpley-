import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { HSTS } from "./src/lib/bao_mat/csp";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** UI12: header bảo mật cơ bản cho mọi trang (không chặn Turnstile hay PostHog: chỉ cấm trang BỊ nhúng vào nơi khác). */
const BAO_MAT = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  // BM6: chỉ đi qua https trong 2 năm. Content-Security-Policy có nonce nên do proxy đặt theo từng trang (src/proxy.ts).
  { key: "Strict-Transport-Security", value: HSTS },
  // AV1 (ASVS 3.4.8): trang khác không giữ được tham chiếu tới cửa sổ của ta.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

/** AV1: phản hồi API không bao giờ là trang để vẽ, và chỉ chính trang này được nhúng. */
const BAO_MAT_API = [
  { key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'; base-uri 'none'" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // MD3: phông chữ tiếng Việt cho PDF phiếu mã (đọc bằng fs lúc chạy, nên phải kèm vào hàm).
  outputFileTracingIncludes: { "/api/ma-dang-nhap/phat": ["./src/lib/ma_ca_nhan/phong/*.ttf"] },
  async headers() {
    return [
      { source: "/:path*", headers: BAO_MAT },
      // Trừ /api/media: route đó tự đặt CSP có sandbox và CORP, không để header chung chồng lên.
      { source: "/api/:path((?!media/).*)", headers: BAO_MAT_API },
      // AV1 (ASVS 14.3.1): bấm đăng xuất (Server Action của trang này) thì trình duyệt xoá bộ đệm và dữ liệu lưu; cookie tuỳ chọn giữ.
      ...["/dang-xuat", "/en/sign-out"].map((source) => ({
        source,
        has: [{ type: "header" as const, key: "next-action" }],
        headers: [{ key: "Clear-Site-Data", value: '"cache", "storage"' }],
      })),
      { source: "/logo.svg", headers: [{ key: "Content-Type", value: "image/svg+xml; charset=utf-8" }] },
      // BS5: service worker và quy tắc của nó luôn được kiểm tra lại (không lưu ở CDN/trình duyệt) để bản mới có hiệu lực ngay.
      { source: "/:sw(sw.js|sw-quy-tac.js)", headers: [{ key: "Cache-Control", value: "no-cache, max-age=0" }, { key: "Service-Worker-Allowed", value: "/" }] },
      { source: "/offline.html", headers: [{ key: "Cache-Control", value: "no-cache, max-age=0" }] },
      // Biểu tượng ứng dụng hiếm khi đổi: lưu 7 ngày ở trình duyệt và CDN.
      { source: "/:icon(icon-192.png|icon-512.png|icon-maskable-512.png)", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] },
    ];
  },
};

export default withNextIntl(nextConfig);
