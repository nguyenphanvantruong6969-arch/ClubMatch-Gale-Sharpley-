import NutGui from "@/components/ui/NutGui";
import { getTranslations } from "@/i18n/dich_may_chu";
import { huyXacNhanAction, xacNhanThamGiaAction } from "@/app/[locale]/cong-cu-clb/actions";
import HangGap from "./HangGap";
import { soGio, type ThamGiaClb } from "@/lib/phan_bo/cong_cu_clb";

/** QL5: số buổi, số giờ, vai trò của từng học sinh; giáo viên xác nhận để học sinh in được. */
export default async function XacNhanThamGia({ locale, d, an }: { locale: string; d: ThamGiaClb; an: React.ReactNode }) {
  if (d.hoc_sinh.length === 0) return null;
  const t = await getTranslations({ locale, namespace: "hocKy.thamGia" });
  const b = await getTranslations({ locale, namespace: "hocKy.ban" });
  const canXacNhan = d.hoc_sinh.filter((h) => !h.da_xac_nhan || h.co_thay_doi).length;
  return (
    <HangGap nhom="ca-ky" ten={t.giu("tieuDe")} tinhTrang={canXacNhan === 0 ? t.giu("du") : t.giu("cho", { n: canXacNhan })}>
      <p className="muted">{canXacNhan === 0 ? t.giu("daDu") : t.giu("conLai", { n: canXacNhan })}</p>
      {canXacNhan > 0 && (
        <form action={xacNhanThamGiaAction} className="row-actions">
          {an}
          <NutGui className="btn btn-secondary">{t.giu("xacNhanCaLop")}</NutGui>
        </form>
      )}
      <ul className="notice-list">
        {d.hoc_sinh.map((h) => {
          const ten = h.ten || b("khongTen");
          return (
            <li key={h.membership_id} className="notice-item hang-viec">
              <div>
                <p className="notice-text"><strong>{ten}</strong> {h.lop}</p>
                <p className="muted">
                  {t("dong", { co: h.so_buoi_co_mat, tong: h.so_buoi_tong, gio: soGio(h.so_phut, locale), vai: t(`vaiTro.${h.vai_tro}`) })}
                  {" "}{h.da_xac_nhan && (h.co_thay_doi ? `${t("coThayDoi")}.` : `${t("daXacNhan")}.`)}
                </p>
              </div>
              <div>
                {(!h.da_xac_nhan || h.co_thay_doi) && (
                  <form action={xacNhanThamGiaAction}>
                    {an}<input type="hidden" name="ms" value={h.membership_id} />
                    <NutGui className="link-btn" aria-label={`${t("xacNhan")}: ${ten}`}>{t.giu("xacNhan")}</NutGui>
                  </form>
                )}
                {h.record_id && (
                  <form action={huyXacNhanAction}>
                    {an}<input type="hidden" name="record" value={h.record_id} />
                    <NutGui className="link-btn" aria-label={`${t("huy")}: ${ten}`}>{t.giu("huy")}</NutGui>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </HangGap>
  );
}
