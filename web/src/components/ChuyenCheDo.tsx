"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { CHE_DO, docCheDo, ghiCheDo, type CheDo } from "@/lib/giao_dien/che_do";

const nguoiNghe = new Set<() => void>();
function dangKy(cb: () => void) {
  nguoiNghe.add(cb);
  return () => void nguoiNghe.delete(cb);
}

const ICON: Record<CheDo, React.ReactNode> = {
  system: <path d="M10 3a7 7 0 1 0 0 14V3z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" />,
  light: (
    <>
      <circle cx="10" cy="10" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  dark: <path d="M16.5 11.8A6.8 6.8 0 0 1 8.2 3.5a6.8 6.8 0 1 0 8.3 8.3z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />,
};

/** PX2: nút đổi giao diện Theo thiết bị → Sáng → Đêm. Lưu cookie `cm_theme`; không có cookie thì theo hệ thống. */
export default function ChuyenCheDo() {
  const t = useTranslations("px2");
  // Máy chủ và lần vẽ đầu của trình duyệt luôn là "system" (khớp HTML tĩnh); ngay sau đó đọc cookie, không cần effect.
  const che = useSyncExternalStore(dangKy, () => docCheDo(document.cookie), () => "system" as CheDo);

  function doi() {
    const tiep = CHE_DO[(CHE_DO.indexOf(che) + 1) % CHE_DO.length];
    document.cookie = ghiCheDo(tiep);
    if (tiep === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = tiep;
    nguoiNghe.forEach((f) => f());
  }

  return (
    <button type="button" className="theme-btn" onClick={doi} aria-label={`${t("nhan")}: ${t(che)}`} title={`${t("nhan")}: ${t(che)}`}>
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">{ICON[che]}</svg>
    </button>
  );
}
