"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { SU_KIEN_CHO } from "@/components/ui/NutGui";

/** PX30: một vùng báo chung cho cả app, đọc «Đang xử lý» khi một `NutGui` đang chờ máy chủ. Chỉ trình đọc màn hình nghe. */
export default function BaoDangXuLy() {
  const t = useTranslations("a11y");
  const [cho, setCho] = useState(false);
  useEffect(() => {
    const nghe = (e: Event) => setCho((e as CustomEvent<boolean>).detail);
    document.addEventListener(SU_KIEN_CHO, nghe);
    return () => document.removeEventListener(SU_KIEN_CHO, nghe);
  }, []);
  return <p className="visually-hidden" role="status">{cho ? t("dangXuLy") : ""}</p>;
}
