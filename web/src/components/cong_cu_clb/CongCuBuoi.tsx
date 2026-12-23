import BanCanSuMuc from "./BanCanSuMuc";
import { DsNhatKy } from "./NhatKyBuoi";
import XacNhanThamGia from "./XacNhanThamGia";
import type { BanCanSu, NhatKy, ThamGiaClb } from "@/lib/phan_bo/cong_cu_clb";
import type { DiemDanhClb } from "@/lib/phan_bo/diem_danh";
import { moChoGiaiDoan } from "@/lib/phan_bo/danh_sach_cho";

/** QL3..QL5: phần ít dùng của một CLB, gấp lại dưới phần điểm danh (một việc chính mỗi màn hình). */
export default async function CongCuBuoi({ locale, org, ve, d, nhatKy, ban, thamGia }: {
  locale: string; org: string; ve: "a" | "t"; d: DiemDanhClb; nhatKy: NhatKy | null; ban: BanCanSu | null; thamGia: ThamGiaClb | null;
}) {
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
    <section className="section">
      {nhatKy && <DsNhatKy locale={locale} d={nhatKy} />}
      {ban && <BanCanSuMuc locale={locale} d={ban} hocSinh={d.hoc_sinh} mo={moChoGiaiDoan(d.term.phase)} an={an} />}
      {thamGia && <XacNhanThamGia locale={locale} d={thamGia} an={an} />}
    </section>
  );
}
