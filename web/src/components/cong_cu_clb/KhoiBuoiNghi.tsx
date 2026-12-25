import NutGui from "@/components/ui/NutGui";
import { getTranslations } from "@/i18n/dich_may_chu";
import { baoNghiAction, doiPhongAction, moLaiBuoiAction } from "@/app/[locale]/cong-cu-clb/actions";
import HangGap from "./HangGap";
import XemTruocTin from "./XemTruocTin";
import { KHOA_TIN, LY_DO_MAX, type MauTin } from "@/lib/phan_bo/buoi_nghi";
import { BUOI_MAX } from "@/lib/phan_bo/cong_cu_clb";
import type { Nghi } from "@/lib/lich/ics";

/** Tin gửi đi luôn là tiếng Việt, kể cả khi người bấm đang xem giao diện tiếng Anh. */
async function mauTin(): Promise<MauTin> {
  const t = await getTranslations({ locale: "vi", namespace: "buoiNghi" });
  return Object.fromEntries(KHOA_TIN.map((k) => [k, t.raw(`tin.${k}`) as string])) as MauTin;
}

/** BN1: hai hàng gấp của buổi đang chọn (mỗi hàng một ô, một tin, một nút), cho ngày từ hôm nay có buổi. */
export default async function KhoiBuoiNghi({ locale, ngay, clb, soNhan, daDiemDanh, phong, an }: {
  locale: string; ngay: string; clb: string; soNhan: number; daDiemDanh: boolean; phong: string; an: React.ReactNode;
}) {
  const t = await getTranslations({ locale, namespace: "buoiNghi" });
  const mau = await mauTin();
  const chung = { mau, clb, ngay, nhanXem: t.giu("xemTruoc", { n: soNhan }) };
  return (
    <>
      <HangGap nhom="buoi" ten={t.giu("khoiPhong")}>
        {daDiemDanh && <p className="muted">{t.giu("daDiemDanh")}</p>}
        {phong && <p>{t.giu("dangGhi", { phong })}</p>}
        <form action={doiPhongAction} className="form-grid">
          {an}
          <XemTruocTin {...chung} loai="phong" o={{ id: "bn-phong", name: "phong", nhan: t.giu("phong"), toiDa: BUOI_MAX.diaDiem, batBuoc: true, dangGhi: phong }} />
          <div className="row-actions"><NutGui className="btn btn-secondary">{t.giu("nutPhong")}</NutGui></div>
        </form>
      </HangGap>
      {!daDiemDanh && (
        <HangGap nhom="buoi" ten={t.giu("khoiNghi")}>
          <form action={baoNghiAction} className="form-grid">
            {an}
            <XemTruocTin {...chung} loai="nghi" o={{ id: "bn-ly-do", name: "ly_do", nhan: t.giu("lyDo"), goiY: t.giu("lyDoGoiY"), toiDa: LY_DO_MAX }} />
            <div className="row-actions"><NutGui className="btn btn-secondary">{t.giu("nutNghi")}</NutGui></div>
          </form>
        </HangGap>
      )}
    </>
  );
}

/** BN1: ngày đang chọn đã nghỉ: không điểm danh, không soạn kế hoạch, chỉ còn nút sinh hoạt lại. */
export async function BuoiDaNghi({ locale, nghi, clb, soNhan, homNay, an }: { locale: string; nghi: Nghi; clb: string; soNhan: number; homNay: string; an: React.ReactNode }) {
  const t = await getTranslations({ locale, namespace: "buoiNghi" });
  const toi = nghi.ngay >= homNay;
  // NC1: ngày nghỉ chung do quản trị đặt; câu lạc bộ không mở lại được.
  if (nghi.chung) return <p className="giu-dong">{t.giu("truongNghi", { ten: nghi.ly_do })}</p>;
  return (
    <>
      <p>{t.giu("daNghi")}</p>
      {nghi.ly_do && <p className="giu-dong">{t.giu("lyDoHien", { ly_do: nghi.ly_do })}</p>}
      <form action={moLaiBuoiAction} className="form-grid">
        {an}
        {toi ? <XemTruocTin mau={await mauTin()} loai="mo" clb={clb} ngay={nghi.ngay} nhanXem={t.giu("xemTruoc", { n: soNhan })} />
          : <p className="muted">{t.giu("quaRoi")}</p>}
        <div className="row-actions"><NutGui className="link-btn">{t.giu("nutMo")}</NutGui></div>
      </form>
    </>
  );
}
