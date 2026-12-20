"use client";

// C6: tải PostHog sau khi trang hiện (không chặn hiển thị), chỉ khi đã cấu hình. Không hiển thị gì.
import { useEffect } from "react";
import { cauHinhPostHog } from "@/lib/phan_tich/cau_hinh";
import { laSuKienPheu, TEN_SU_KIEN_DOM, type SuKienPheu } from "@/lib/phan_tich/su_kien";

export default function PhanTich() {
  useEffect(() => {
    const cfg = cauHinhPostHog(
      process.env.NEXT_PUBLIC_POSTHOG_KEY,
      process.env.NEXT_PUBLIC_POSTHOG_HOST,
      process.env.NEXT_PUBLIC_VERCEL_ENV,
    );
    if (!cfg) return;
    let huy = false;
    // MD4: sự kiện phễu (chỉ tên, không thuộc tính) đến trước khi PostHog tải xong thì giữ trong hàng chờ.
    const cho: SuKienPheu[] = [];
    let gui: ((t: SuKienPheu) => void) | null = null;
    const nghe = (e: Event) => {
      const ten = (e as CustomEvent<unknown>).detail;
      if (!laSuKienPheu(ten)) return;
      if (gui) gui(ten);
      else if (cho.length < 10) cho.push(ten);
    };
    window.addEventListener(TEN_SU_KIEN_DOM, nghe);
    void import("posthog-js").then(({ default: posthog }) => {
      if (huy) return;
      if (!posthog.__loaded) posthog.init(cfg.khoa, cfg.tuyChon);
      gui = (t) => posthog.capture(t, {});
      for (const t of cho.splice(0)) gui(t);
    });
    return () => {
      huy = true;
      window.removeEventListener(TEN_SU_KIEN_DOM, nghe);
    };
  }, []);
  return null;
}
