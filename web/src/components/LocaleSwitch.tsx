"use client";

import { useState, type MouseEvent } from "react";
import { useLocale } from "next-intl";
import { useTranslations } from "@/i18n/dich";
import { usePathname } from "next/navigation";
import { LOCALES, type Locale } from "@/i18n/config";
import { doiNgonNgu } from "@/lib/ngon_ngu/doi";
import { doiDuong, ngonNguCuaDuong } from "@/lib/ngon_ngu/duong";

/**
 * Nút VI / EN. Vẫn là hai liên kết thật tới cùng một trang ở mỗi ngôn ngữ (mở thẻ mới, máy tìm kiếm, chưa có script đều dùng được).
 * NN1: bấm thường thì KHÔNG sang trang khác: địa chỉ đổi tại chỗ, chữ được thay trên chính trang đang mở (`GiuNgonNgu`), nên vị trí
 * đang đọc, menu, ô đang nhập và bước đang chạy còn nguyên. Nút đổi dấu chọn ngay, không chờ chữ mới.
 * Không tải sẵn (`next/link`): hai ngôn ngữ dùng chung một cây trang, tải sẵn bản kia sẽ lẫn chữ của nó vào bản đang xem.
 */
export default function LocaleSwitch() {
  const t = useTranslations("lang");
  const dangHien = useLocale() as Locale;
  const duong = usePathname();
  // NN2: ngôn ngữ vừa bấm, tính từ địa chỉ lúc bấm: vệt chọn trượt ngay, không đợi router báo địa chỉ mới (mạng chậm, bấm liên tục).
  const [vua, setVua] = useState<{ l: Locale; tu: string | null } | null>(null);
  const chon = vua && vua.tu === duong ? vua.l : duong ? ngonNguCuaDuong(duong) : dangHien;
  const bam = (e: MouseEvent, l: Locale) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    // Mất mạng thì để trình duyệt mở như liên kết thường (trang báo mất mạng có sẵn), không đổi nửa chừng.
    if (!navigator.onLine) return;
    e.preventDefault();
    if (l === ngonNguCuaDuong(window.location.pathname)) return;
    setVua({ l, tu: duong });
    doiNgonNgu(l);
  };
  return (
    <div role="group" aria-label={t("label")} className="lang-switch" aria-busy={chon !== dangHien || undefined}>
      {LOCALES.map((l) => (
        <a key={l} href={doiDuong(duong ?? "/", l)} onClick={(e) => bam(e, l)} lang={l} hrefLang={l} aria-current={chon === l ? "true" : undefined} aria-label={`${l.toUpperCase()}, ${t(l)}`}>
          {l.toUpperCase()}
        </a>
      ))}
    </div>
  );
}
