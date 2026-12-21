"use client";

// C6 + PX1 + MD4 + CK1: tải PostHog khi trình duyệt rảnh, chỉ khi đã cấu hình, người dùng ĐÃ ĐỒNG Ý (cookie cm_dong_y còn hạn)
// và không gửi tín hiệu "không theo dõi". Rút lại đồng ý thì dừng ngay (opt-out) mà không cần tải lại trang. Không hiển thị gì.
import { useEffect } from "react";
import { cauHinhPostHog } from "@/lib/phan_tich/cau_hinh";
import { SU_KIEN_DONG_Y_DOI, docDongY, duocDoLuong } from "@/lib/dong_y_cookie/dong_y";
import { laSuKienPheu, TEN_SU_KIEN_DOM, type SuKienPheu } from "@/lib/phan_tich/su_kien";

export default function PhanTich() {
  useEffect(() => {
    const cfg = cauHinhPostHog(
      process.env.NEXT_PUBLIC_POSTHOG_KEY,
      process.env.NEXT_PUBLIC_POSTHOG_HOST,
      process.env.NEXT_PUBLIC_VERCEL_ENV,
    );
    if (!cfg) return;
    const choPhep = () => duocDoLuong(docDongY(document.cookie, Date.now()), navigator);
    // MD4: sự kiện phễu (chỉ tên, không thuộc tính) đến trước khi PostHog tải xong thì giữ trong hàng chờ.
    const cho: SuKienPheu[] = [];
    let gui: ((t: SuKienPheu) => void) | null = null;
    let ph: { opt_in_capturing: () => void; opt_out_capturing: () => void; capture: (t: string, p: object) => unknown } | null = null;
    let huy = false;
    let huyNap: (() => void) | null = null;
    const nghe = (e: Event) => {
      const ten = (e as CustomEvent<unknown>).detail;
      if (!laSuKienPheu(ten) || !choPhep()) return;
      if (gui) gui(ten);
      else if (cho.length < 10) cho.push(ten);
    };
    // PX1: chờ trình duyệt rảnh rồi mới tải PostHog, để không tranh băng thông với nội dung đầu trang.
    const napLuc = (cb: () => void) => {
      if ("requestIdleCallback" in window) {
        const h = window.requestIdleCallback(cb, { timeout: 4000 });
        return () => window.cancelIdleCallback(h);
      }
      const h = setTimeout(cb, 1500);
      return () => clearTimeout(h);
    };
    const bat = () => {
      if (ph) {
        const p = ph;
        p.opt_in_capturing();
        gui = (t) => p.capture(t, {});
        return;
      }
      if (huyNap) return;
      huyNap = napLuc(() => {
        void import("posthog-js").then(({ default: posthog }) => {
          if (huy || !choPhep()) return;
          if (!posthog.__loaded) posthog.init(cfg.khoa, cfg.tuyChon);
          else posthog.opt_in_capturing();
          ph = posthog;
          gui = (t) => posthog.capture(t, {});
          for (const t of cho.splice(0)) gui(t);
        });
      });
    };
    const tat = () => {
      cho.length = 0;
      gui = null;
      huyNap?.();
      huyNap = null;
      ph?.opt_out_capturing();
    };
    const doi = () => (choPhep() ? bat() : tat());
    window.addEventListener(TEN_SU_KIEN_DOM, nghe);
    window.addEventListener(SU_KIEN_DONG_Y_DOI, doi);
    if (choPhep()) bat();
    return () => {
      huy = true;
      huyNap?.();
      window.removeEventListener(TEN_SU_KIEN_DOM, nghe);
      window.removeEventListener(SU_KIEN_DONG_Y_DOI, doi);
    };
  }, []);
  return null;
}
