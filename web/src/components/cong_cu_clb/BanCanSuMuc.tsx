import NutGui from "@/components/ui/NutGui";
import { getTranslations } from "next-intl/server";
import { datBanCanSuAction } from "@/app/[locale]/cong-cu-clb/actions";
import HangGap from "./HangGap";
import type { BanCanSu } from "@/lib/phan_bo/cong_cu_clb";
import type { HsDiemDanh } from "@/lib/phan_bo/diem_danh";

/** QL4: giáo viên bổ nhiệm trưởng / phó trong số học sinh đang ở CLB. */
export default async function BanCanSuMuc({ locale, d, hocSinh, mo, an }: {
  locale: string; d: BanCanSu; hocSinh: HsDiemDanh[]; mo: boolean; an: React.ReactNode;
}) {
  const t = await getTranslations({ locale, namespace: "hocKy.ban" });
  return (
    <HangGap nhom="ca-ky" ten={t("trangTieuDe")} tinhTrang={d.ban.length > 0 ? t("soNguoi", { n: d.ban.length }) : t("chuaCo")}>
      <p className="muted">{t("moTa")}</p>
      {d.ban.length > 0 && (
        <ul className="notice-list">
          {d.ban.map((b) => (
            <li key={b.membership_id} className="notice-item hang-viec">
              <div>
                <p className="notice-text"><strong>{b.ten || t("khongTen")}</strong> {b.lop}</p>
                <p className="muted">{t(`vaiTro.${b.vai_tro}`)}{b.con_trong_clb ? "" : `, ${t("daRoi")}`}</p>
              </div>
              {mo && (
                <form action={datBanCanSuAction}>
                  {an}
                  <input type="hidden" name="ms" value={b.membership_id} />
                  <input type="hidden" name="bo" value="1" />
                  <NutGui className="link-btn" aria-label={`${t("bo")}: ${b.ten || t("khongTen")}`}>{t("bo")}</NutGui>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
      {mo && hocSinh.length > 0 && (
        <form action={datBanCanSuAction} className="form-row">
          {an}
          <div className="field">
            <label htmlFor="ban-ms">{t("chonHocSinh")}</label>
            <select id="ban-ms" name="ms" required defaultValue="">
              <option value="" disabled>{t("chon")}</option>
              {hocSinh.map((h) => <option key={h.membership_id} value={h.membership_id}>{`${h.ten || t("khongTen")} ${h.lop}`}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="ban-vai">{t("vaiTroNhan")}</label>
            <select id="ban-vai" name="vai_tro" defaultValue="truong">
              <option value="truong">{t("vaiTro.truong")}</option>
              <option value="pho">{t("vaiTro.pho")}</option>
            </select>
          </div>
          <NutGui className="btn btn-secondary">{t("boNhiem")}</NutGui>
        </form>
      )}
    </HangGap>
  );
}
