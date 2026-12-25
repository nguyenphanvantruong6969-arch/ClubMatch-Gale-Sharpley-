import { getTranslations } from "@/i18n/dich_may_chu";
import BanCanSuMuc from "./BanCanSuMuc";
import { DsNhatKy } from "./NhatKyBuoi";
import XacNhanThamGia from "./XacNhanThamGia";
import LichSuDiemDanh from "@/components/diem_danh/LichSuDiemDanh";
import type { BanCanSu, NhatKy, ThamGiaClb } from "@/lib/phan_bo/cong_cu_clb";
import type { DiemDanhClb } from "@/lib/phan_bo/diem_danh";
import { moChoGiaiDoan } from "@/lib/phan_bo/danh_sach_cho";

/** D6, QL3..QL5: phần của cả học kỳ, mỗi mục một hàng gấp dưới phần điểm danh (một việc chính mỗi màn hình). */
export default async function CongCuBuoi({ locale, org, ve, d, nhatKy, ban, thamGia }: {
  locale: string; org: string; ve: "a" | "t"; d: DiemDanhClb; nhatKy: NhatKy | null; ban: BanCanSu | null; thamGia: ThamGiaClb | null;
}) {
  const coHang = d.buoi_gan_day.length > 0 || (nhatKy && (nhatKy.buoi.length > 0 || (nhatKy.nghi ?? []).length > 0)) || ban || (thamGia && thamGia.hoc_sinh.length > 0);
  if (!coHang) return null;
  const t = await getTranslations({ locale, namespace: "diemDanh" });
  const an = (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="org" value={org} />
      <input type="hidden" name="term" value={d.term.id} />
      <input type="hidden" name="club" value={d.clb.id} />
      <input type="hidden" name="ve" value={ve} />
      <input type="hidden" name="trang" value="buoi" />
    </>
  );
  return (
    <section className="section" aria-labelledby="ca-ky">
      <h2 id="ca-ky">{t.giu("caKy")}</h2>
      <div className="hang-gap-ds">
      <LichSuDiemDanh locale={locale} d={d} />
      {nhatKy && <DsNhatKy locale={locale} d={nhatKy} />}
      {ban && <BanCanSuMuc locale={locale} d={ban} hocSinh={d.hoc_sinh} mo={moChoGiaiDoan(d.term.phase)} an={an} />}
      {thamGia && <XacNhanThamGia locale={locale} d={thamGia} an={an} />}
      </div>
    </section>
  );
}
