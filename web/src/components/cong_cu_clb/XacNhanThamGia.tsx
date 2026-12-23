import { getTranslations } from "next-intl/server";
import { huyXacNhanAction, xacNhanThamGiaAction } from "@/app/[locale]/cong-cu-clb/actions";
import { soGio, type ThamGiaClb } from "@/lib/phan_bo/cong_cu_clb";

/** QL5: số buổi, số giờ, vai trò của từng học sinh; giáo viên xác nhận để học sinh in được. */
export default async function XacNhanThamGia({ locale, d, an }: { locale: string; d: ThamGiaClb; an: React.ReactNode }) {
  if (d.hoc_sinh.length === 0) return null;
  const t = await getTranslations({ locale, namespace: "hocKy.thamGia" });
  const b = await getTranslations({ locale, namespace: "hocKy.ban" });
  const canXacNhan = d.hoc_sinh.filter((h) => !h.da_xac_nhan || h.co_thay_doi).length;
  return (
    <details className="gy-mo">
      <summary>{t("tieuDe")}</summary>
      <p className="muted">{canXacNhan === 0 ? t("daDu") : t("conLai", { n: canXacNhan })}</p>
      <form action={xacNhanThamGiaAction} className="row-actions">
        {an}
        <button className="btn btn-secondary" type="submit">{t("xacNhanCaLop", { n: d.hoc_sinh.length })}</button>
      </form>
      <ul className="notice-list">
        {d.hoc_sinh.map((h) => (
          <li key={h.membership_id} className="notice-item">
            <p className="notice-text"><strong>{h.ten || b("khongTen")}</strong> {h.lop}</p>
            <p>{t("dong", { co: h.so_buoi_co_mat, tong: h.so_buoi_tong, gio: soGio(h.so_phut, locale), vai: t(`vaiTro.${h.vai_tro}`) })}</p>
            <p className="muted">{!h.da_xac_nhan ? t("chuaXacNhan") : h.co_thay_doi ? t("coThayDoi") : t("daXacNhan")}</p>
            <div className="notice-actions">
              {(!h.da_xac_nhan || h.co_thay_doi) && (
                <form action={xacNhanThamGiaAction}>
                  {an}<input type="hidden" name="ms" value={h.membership_id} />
                  <button className="btn btn-secondary btn-small" type="submit">{t("xacNhan")}</button>
                </form>
              )}
              {h.record_id && (
                <form action={huyXacNhanAction}>
                  {an}<input type="hidden" name="record" value={h.record_id} />
                  <button className="btn btn-secondary btn-small" type="submit">{t("huy")}</button>
                </form>
              )}
            </div>
          </li>
        ))}
      </ul>
    </details>
  );
}
