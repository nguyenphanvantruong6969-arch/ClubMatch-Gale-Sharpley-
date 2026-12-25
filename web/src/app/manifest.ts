import type { MetadataRoute } from "next";

/**
 * Tệp kê khai ứng dụng (F6/D3, nửa đầu): để "Thêm vào màn hình chính" hoạt động trên Chrome Android và Safari iOS.
 * BS5 (nửa sau): `public/sw.js` (đăng ký bởi `DangKyOffline`) tải trước trang `/offline.html` + biểu tượng, lưu dần `/_next/static/*`;
 * mở trang khi mất mạng thì hiện trang offline VI/EN. KHÔNG lưu HTML đã đăng nhập hay phản hồi API (máy trường dùng chung).
 * Màu lấy từ tokens.css (`--c-surface`, #fff8f6, trùng `viewport.themeColor` ở layout). Biểu tượng sinh từ `public/logo.svg`.
 * Không đụng trang đăng nhập: `start_url` là trang chủ công khai.
 */
const MANIFEST_MAU = "#fff8f6";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "ClubMatch",
    short_name: "ClubMatch",
    description: "Đăng ký và xếp câu lạc bộ cho trường học.",
    lang: "vi",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: MANIFEST_MAU,
    theme_color: MANIFEST_MAU,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
