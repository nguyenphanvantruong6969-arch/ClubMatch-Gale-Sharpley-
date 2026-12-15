"use client";

// BS5: đăng ký service worker (public/sw.js) để ứng dụng đã cài mở được khi mất mạng.
// Chỉ ở bản chạy thật (production); bản dev không đăng ký để không giữ cache cũ khi sửa code. Không hiển thị gì.
import { useEffect } from "react";

export default function DangKyOffline() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const dangKy = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // Không đăng ký được (chế độ riêng tư, trình duyệt cũ): ứng dụng vẫn chạy bình thường, chỉ không có trang offline.
      });
    };
    if (document.readyState === "complete") dangKy();
    else {
      window.addEventListener("load", dangKy, { once: true });
      return () => window.removeEventListener("load", dangKy);
    }
  }, []);
  return null;
}
