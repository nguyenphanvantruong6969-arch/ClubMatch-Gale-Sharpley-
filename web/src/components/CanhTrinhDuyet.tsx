import NutGui from "@/components/ui/NutGui";
import { getTranslations } from "@/i18n/dich_may_chu";
import { daDocNhacTrinhDuyet } from "@/lib/giao_dien/trinh_duyet_actions";

/**
 * AV1 (ASVS 3.1.1, 3.7.5): lời nhắc cho trình duyệt cũ. Ẩn hay hiện hoàn toàn bằng CSS (`.canh-cu` trong globals.css), vì trình
 * duyệt quá cũ có thể không chạy được script của trang.
 */
export default async function CanhTrinhDuyet({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "trinhDuyet" });
  return (
    <form action={daDocNhacTrinhDuyet} className="canh-cu">
      <div className="wrap">
        <p>{t.giu("cu")}</p>
        <NutGui className="link-btn">{t.giu("daHieu")}</NutGui>
      </div>
    </form>
  );
}
