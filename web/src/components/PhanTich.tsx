"use client";

// C6: tải PostHog sau khi trang hiện (không chặn hiển thị), chỉ khi đã cấu hình. Không hiển thị gì.
import { useEffect } from "react";
import { cauHinhPostHog } from "@/lib/phan_tich/cau_hinh";

export default function PhanTich() {
  useEffect(() => {
    const cfg = cauHinhPostHog(
      process.env.NEXT_PUBLIC_POSTHOG_KEY,
      process.env.NEXT_PUBLIC_POSTHOG_HOST,
      process.env.NEXT_PUBLIC_VERCEL_ENV,
    );
    if (!cfg) return;
    let huy = false;
    void import("posthog-js").then(({ default: posthog }) => {
      if (!huy && !posthog.__loaded) posthog.init(cfg.khoa, cfg.tuyChon);
    });
    return () => {
      huy = true;
    };
  }, []);
  return null;
}
