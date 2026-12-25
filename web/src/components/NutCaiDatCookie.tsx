"use client";

import { useTranslations } from "@/i18n/dich";
import { SU_KIEN_MO_CAI_DAT } from "@/lib/dong_y_cookie/dong_y";

/** CK1: nút ở chân trang, mở lại hộp đồng ý để đổi hoặc rút lại (dễ như lúc đồng ý). */
export default function NutCaiDatCookie() {
  const t = useTranslations("footer");
  return (
    <button type="button" className="link-btn" onClick={() => window.dispatchEvent(new CustomEvent(SU_KIEN_MO_CAI_DAT))}>
      {t.giu("cookie")}
    </button>
  );
}
