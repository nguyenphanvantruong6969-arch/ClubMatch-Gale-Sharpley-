import { getTranslations } from "@/i18n/dich_may_chu";
import { layPhien } from "@/lib/auth/phien";
import { docCheDo } from "@/lib/che_do/chi_doc";

/**
 * A6: dải thông báo đầu mỗi cổng khi hệ thống đang ở chế độ chỉ đọc. Chỉ là thông báo; CSDL mới là nơi chặn ghi
 * (trigger `a0_chi_doc`). Lỗi đọc thì không hiện gì.
 */
export default async function BangChiDoc({ locale }: { locale: string }) {
  const p = await layPhien();
  if ("loi" in p) return null;
  const c = await docCheDo(p.rest);
  if (!c?.read_only) return null;
  const t = await getTranslations({ locale, namespace: "chiDoc" });
  return (
    <div className="read-only-bar" role="status">
      <div className="wrap">
        <strong>{t.giu("bangTitle")}</strong> {t("bangMoTa")}
        {c.read_only_reason ? <> {t.giu("lyDo", { lyDo: c.read_only_reason })}</> : null}
      </div>
    </div>
  );
}
