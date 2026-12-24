import { getTranslations } from "next-intl/server";
import { baoNghiAction, doiPhongAction, moLaiBuoiAction } from "@/app/[locale]/cong-cu-clb/actions";
import XemTruocTin from "./XemTruocTin";
import { KHOA_TIN, LY_DO_MAX, type MauTin } from "@/lib/phan_bo/buoi_nghi";
import { BUOI_MAX, ngayThu } from "@/lib/phan_bo/cong_cu_clb";
import type { Nghi } from "@/lib/lich/ics";

/** Tin gửi đi luôn là tiếng Việt, kể cả khi người bấm đang xem giao diện tiếng Anh. */
async function mauTin(): Promise<MauTin> {
  const t = await getTranslations({ locale: "vi", namespace: "buoiNghi" });
  return Object.fromEntries(KHOA_TIN.map((k) => [k, t.raw(`tin.${k}`) as string])) as MauTin;
}

/** BN1: hai mục gấp riêng dưới ô chọn ngày (mỗi mục một ô, một tin, một nút), cho ngày từ hôm nay có buổi. */
export default async function KhoiBuoiNghi({ locale, ngay, clb, soNhan, daDiemDanh, phong, an }: {
  locale: string; ngay: string; clb: string; soNhan: number; daDiemDanh: boolean; phong: string; an: React.ReactNode;
}) {
  const t = await getTranslations({ locale, namespace: "buoiNghi" });
  const mau = await mauTin();
  const chung = { mau, clb, ngay, nhanXem: t("xemTruoc") };
  return (
    <>
      {!daDiemDanh && (
        <details className="gy-mo">
          <summary>{t("khoiNghi")}</summary>
          <p className="muted">{t("soNhan", { n: soNhan })}</p>
          <form action={baoNghiAction} className="form-grid">
            {an}
            <XemTruocTin {...chung} loai="nghi" o={{ id: "bn-ly-do", name: "ly_do", nhan: t("lyDo"), goiY: t("lyDoGoiY"), toiDa: LY_DO_MAX }} />
            <div className="row-actions"><button className="btn btn-secondary" type="submit">{t("nutNghi")}</button></div>
          </form>
        </details>
      )}
      <details className="gy-mo">
        <summary>{t("khoiPhong")}</summary>
        <p className="muted">{t("soNhan", { n: soNhan })}</p>
        {daDiemDanh && <p className="muted">{t("daDiemDanh")}</p>}
        {phong && <p>{t("dangGhi", { phong })}</p>}
        <form action={doiPhongAction} className="form-grid">
          {an}
          <XemTruocTin {...chung} loai="phong" o={{ id: "bn-phong", name: "phong", nhan: t("phong"), toiDa: BUOI_MAX.diaDiem, batBuoc: true, dangGhi: phong }} />
          <div className="row-actions"><button className="btn btn-secondary" type="submit">{t("nutPhong")}</button></div>
        </form>
      </details>
    </>
  );
}

/** BN1: ngày đang chọn đã nghỉ: không điểm danh, không soạn kế hoạch, chỉ còn nút sinh hoạt lại. */
export async function BuoiDaNghi({ locale, nghi, clb, homNay, an }: { locale: string; nghi: Nghi; clb: string; homNay: string; an: React.ReactNode }) {
  const t = await getTranslations({ locale, namespace: "buoiNghi" });
  const toi = nghi.ngay >= homNay;
  return (
    <>
      <p><strong>{t("daNghi", { ngay: ngayThu(nghi.ngay, locale) })}</strong></p>
      {nghi.ly_do && <p className="giu-dong">{t("lyDoHien", { ly_do: nghi.ly_do })}</p>}
      <form action={moLaiBuoiAction} className="form-grid">
        {an}
        {toi ? <XemTruocTin mau={await mauTin()} loai="mo" clb={clb} ngay={nghi.ngay} nhanXem={t("xemTruoc")} />
          : <p className="muted">{t("quaRoi")}</p>}
        <div className="row-actions"><button className="btn btn-secondary" type="submit">{t("nutMo")}</button></div>
      </form>
    </>
  );
}
