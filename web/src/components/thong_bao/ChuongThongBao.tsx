import { cache } from "react";
import { getTranslations } from "@/i18n/dich_may_chu";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";
import { layPhien } from "@/lib/auth/phien";
import { docThongBao, nhanSo } from "@/lib/thong_bao/du_lieu";

/**
 * B2: chuông thông báo ở đầu mỗi cổng. Chỉ đếm (gọi `thong_bao_cua_toi(0)`, việc này cũng tạo nhắc hạn đến lúc), danh sách nằm
 * ở trang /thong-bao. Lỗi đọc thì không hiện gì để không chặn cổng.
 */
/** BT3: chuông có thể đặt hai chỗ (dòng trên nội dung và thanh bên) nhưng mỗi lượt xem chỉ đếm một lần. */
const demChuong = cache(async () => {
  const p = await layPhien();
  return "loi" in p ? null : docThongBao(p.rest, 0);
});

export default async function ChuongThongBao({ locale }: { locale: string }) {
  const r = await demChuong();
  if (!r?.ok || !r.data) return null;
  const t = await getTranslations({ locale, namespace: "thongBao" });
  const so = nhanSo(r.data.chua_doc);
  return (
    <div className="bell-bar no-print">
      <div className="wrap">
        <Link href="/notifications" locale={locale as Locale} className={`bell-link${so ? " has-unread" : ""}`}
          aria-label={so ? t("chuongCo", { so: r.data.chua_doc }) : t("chuongKhong")}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
            <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          </svg>
          <span>{t.giu("tieuDe")}</span>
          {so && <span className="bell-count" aria-hidden="true">{so}</span>}
        </Link>
      </div>
    </div>
  );
}
