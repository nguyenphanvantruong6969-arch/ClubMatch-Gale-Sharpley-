"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "@/i18n/dich";

/**
 * NH4: hạn đóng kèm một trạng thái "Đang mở" hay "Đã đóng" (Truong 2026-12-29), thay cho số ngày còn lại.
 * Theo giờ máy chủ (bù độ lệch đồng hồ máy), nên trang đang mở tự đổi sang "Đã đóng" đúng lúc hết hạn.
 */
export default function HanDangKy({ han, bayDau, children }: { han: string | null; /** Giờ máy chủ (ms) lúc dựng trang. */ bayDau: number; children: React.ReactNode }) {
  const t = useTranslations("dangKy");
  const [bay, setBay] = useState(bayDau);
  const dich = han ? Date.parse(han) : NaN;

  useEffect(() => {
    if (!Number.isFinite(dich)) return;
    const lech = bayDau - Date.now();
    const dat = () => setBay(Date.now() + lech);
    const hen = window.setTimeout(dat, Math.min(Math.max(dich - bayDau, 0), 2_147_000_000));
    // Thẻ bị máy cho ngủ thì hẹn giờ trễ: quay lại thẻ là xét lại ngay.
    document.addEventListener("visibilitychange", dat);
    return () => { window.clearTimeout(hen); document.removeEventListener("visibilitychange", dat); };
  }, [dich, bayDau]);

  if (!Number.isFinite(dich)) return null;
  return (
    <div className="han-dk">
      {children}
      <p className="han-tt">{t.giu(bay < dich ? "trangThai.mo" : "trangThai.dong")}</p>
    </div>
  );
}
