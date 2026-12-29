"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "@/i18n/dich";
import { demNguoc } from "@/lib/hoc_ky/phieu_dang_ky";

/**
 * NH3: hạn đóng cổng trong một dòng: giờ đóng (`children`) rồi thời gian còn lại theo đơn vị lớn nhất (ngày, giờ hoặc phút).
 * Theo giờ máy chủ, đổi đúng lúc sang phút mới, không đếm giây, không chuyển động. Hết hạn thì ẩn.
 */
export default function DemNguoc({ han, bayDau, children }: { han: string | null; /** Giờ máy chủ (ms) lúc dựng trang. */ bayDau: number; children: ReactNode }) {
  const t = useTranslations("dangKy");
  const [bay, setBay] = useState(bayDau);
  useEffect(() => {
    const cuoi = Date.parse(han ?? "");
    if (!Number.isFinite(cuoi)) return;
    const lech = bayDau - Date.now();
    let h: ReturnType<typeof setTimeout> | undefined;
    const nhip = () => {
      clearTimeout(h);
      const nay = Date.now() + lech, con = cuoi - nay;
      setBay(nay);
      if (con > 0) h = setTimeout(nhip, (con % 60_000) + 50);
    };
    const hienLai = () => { if (!document.hidden) nhip(); };
    nhip();
    document.addEventListener("visibilitychange", hienLai);
    return () => { clearTimeout(h); document.removeEventListener("visibilitychange", hienLai); };
  }, [han, bayDau]);
  const con = demNguoc(han, new Date(bay));
  if (!con) return null;
  const [khoa, n] = con.ngay > 0 ? (["conNgay", con.ngay] as const) : con.gio > 0 ? (["conGio", con.gio] as const) : (["conPhut", con.phut] as const);
  return (
    <div className="dem-nguoc">
      {children}
      <p className="dem-con">{t.giu(`dem.${khoa}`, { n })}</p>
    </div>
  );
}
