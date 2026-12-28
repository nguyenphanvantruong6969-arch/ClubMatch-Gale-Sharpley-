"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "@/i18n/dich";
import { demNguoc } from "@/lib/hoc_ky/phieu_dang_ky";

/**
 * Thời gian còn lại tới hạn: hai đơn vị lớn nhất, con số đứng trước (H6), `children` là giờ đóng và tình trạng phiếu.
 * Tự cập nhật mỗi 20 giây theo giờ máy chủ, không đếm giây và không hoạt ảnh (DESIGN.md mục 6). Hết hạn thì ẩn.
 */
export default function DemNguoc({ han, bayDau, children }: { han: string | null; /** Giờ máy chủ (ms) lúc dựng trang. */ bayDau: number; children: ReactNode }) {
  const t = useTranslations("dangKy");
  const [bay, setBay] = useState(bayDau);
  useEffect(() => {
    const lech = bayDau - Date.now();
    const h = setInterval(() => setBay(Date.now() + lech), 20_000);
    return () => clearInterval(h);
  }, [bayDau]);
  const con = demNguoc(han, new Date(bay));
  if (!con) return null;
  return (
    <div className="dem-nguoc">
      <p className="dem-so">
        <span className="visually-hidden">{t("dem.con")} </span>
        {con.map((x) => <span key={x.donVi} className="dem-o"><strong>{x.so}</strong> <span>{t.giu(`dem.${x.donVi}`, { n: x.so })}</span></span>)}
      </p>
      {children}
    </div>
  );
}
