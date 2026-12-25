"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "@/i18n/dich";
import { SU_KIEN_CHO } from "@/components/ui/NutGui";

/** PX30: một vùng báo chung cho cả app, đọc «Đang xử lý» khi một `NutGui` đang chờ máy chủ, hoặc tên việc nếu có `DongCho` (PX32). Chỉ trình đọc màn hình nghe. */
export default function BaoDangXuLy() {
  const t = useTranslations("a11y");
  const [cho, setCho] = useState<boolean | string>(false);
  useEffect(() => {
    const nghe = (e: Event) => {
      const moi = (e as CustomEvent<boolean | string>).detail;
      setCho((cu) => (moi === true && typeof cu === "string" ? cu : moi));
    };
    document.addEventListener(SU_KIEN_CHO, nghe);
    return () => document.removeEventListener(SU_KIEN_CHO, nghe);
  }, []);
  return <p className="visually-hidden" role="status">{typeof cho === "string" ? cho : cho ? t.giu("dangXuLy") : ""}</p>;
}
