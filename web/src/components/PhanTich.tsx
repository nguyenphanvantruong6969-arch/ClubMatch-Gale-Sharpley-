"use client";

// C6 + PX1 + MD4: tải PostHog khi trình duyệt rảnh, chỉ khi đã cấu hình và người dùng không gửi tín hiệu "không theo dõi". Không hiển thị gì.
import { useEffect } from "react";
import { cauHinhPostHog, duocPhepPhanTich } from "@/lib/phan_tich/cau_hinh";
import { laSuKienPheu, TEN_SU_KIEN_DOM, type SuKienPheu } from "@/lib/phan_tich/su_kien";

export default function PhanTich() {
  useEffect(() => {
    const cfg = cauHinhPostHog(
      process.env.NEXT_PUBLIC_POSTHOG_KEY,
      process.env.NEXT_PUBLIC_POSTHOG_HOST,
      process.env.NEXT_PUBLIC_VERCEL_ENV,
    );
    if (!cfg || !duocPhepPhanTich(navigator)) return;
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
        if (huy) return;
        if (!posthog.__loaded) posthog.init(cfg.khoa, cfg.tuyChon);
        gui = (t) => posthog.capture(t, {});
        for (const t of cho.splice(0)) gui(t);
      });
    });
    return () => {
      huy = true;
      bo();
      window.removeEventListener(TEN_SU_KIEN_DOM, nghe);
    };
  }, []);
  return null;
}
