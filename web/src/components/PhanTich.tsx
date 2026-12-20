"use client";

// C6 + PX1: tải PostHog khi trình duyệt rảnh, chỉ khi đã cấu hình và người dùng không gửi tín hiệu "không theo dõi". Không hiển thị gì.
import { useEffect } from "react";
import { cauHinhPostHog, duocPhepPhanTich } from "@/lib/phan_tich/cau_hinh";

export default function PhanTich() {
  useEffect(() => {
    const cfg = cauHinhPostHog(
      process.env.NEXT_PUBLIC_POSTHOG_KEY,
      process.env.NEXT_PUBLIC_POSTHOG_HOST,
      process.env.NEXT_PUBLIC_VERCEL_ENV,
    );
    if (!cfg || !duocPhepPhanTich(navigator)) return;
    let huy = false;
    // PX1: chờ trình duyệt rảnh rồi mới tải PostHog, để không tranh băng thông với nội dung đầu trang.
    const napLuc = (cb: () => void) => {
      if ("requestIdleCallback" in window) {
        const h = window.requestIdleCallback(cb, { timeout: 4000 });
        return () => window.cancelIdleCallback(h);
      }
      const h = setTimeout(cb, 1500);
      return () => clearTimeout(h);
    };
    const bo = napLuc(() => {
      void import("posthog-js").then(({ default: posthog }) => {
        if (!huy && !posthog.__loaded) posthog.init(cfg.khoa, cfg.tuyChon);
      });
    });
    return () => {
      huy = true;
      bo();
    };
  }, []);
  return null;
}
