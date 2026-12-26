import { coBuoi } from "@/lib/phan_bo/buoi_nghi";
import NutGui from "@/components/ui/NutGui";
import { getTranslations } from "@/i18n/dich_may_chu";
import { ghiBuoiAction } from "@/app/[locale]/cong-cu-clb/actions";
import HangGap from "./HangGap";
import { BUOI_MAX, ngayHien, type NhatKy } from "@/lib/phan_bo/cong_cu_clb";

/** QL3: nội dung, địa điểm, thời lượng của buổi đang chọn (kế hoạch nếu là ngày tới), ngay trên màn hình điểm danh. */
export default async function NhatKyBuoi({ locale, d, ngay, an }: { locale: string; d: NhatKy; ngay: string; an: React.ReactNode }) {
  const t = await getTranslations({ locale, namespace: "hocKy.buoi" });
  const b = d.buoi.find((x) => x.ngay === ngay);
  const toi = ngay > d.hom_nay;
  const tomTat = t.ghep((t) => [b?.dia_diem, b?.so_phut ? t("phut", { n: b.so_phut }) : ""].filter(Boolean).join(", "));
  return (
    <HangGap nhom="buoi" ten={toi ? t.giu("keHoach") : t.giu("nhatKy")} tinhTrang={tomTat || (b?.noi_dung ? t.giu("daGhi") : t.giu("chuaGhi"))}>
      <form action={ghiBuoiAction} className="form-grid" key={ngay}>
        {an}
        <div className="field">
          <label htmlFor="b-nd">{t.giu("noiDung")}</label>
          <textarea id="b-nd" name="noi_dung" rows={3} maxLength={BUOI_MAX.noiDung} defaultValue={b?.noi_dung} />
        </div>
        <div className="field">
          <label htmlFor="b-dd">{t.giu("diaDiem")}</label>
          <input id="b-dd" name="dia_diem" type="text" maxLength={BUOI_MAX.diaDiem} defaultValue={b?.dia_diem} />
          <span className="hint">{t.giu("diaDiemGoiY")}</span>
        </div>
        <div className="field">
          <label htmlFor="b-phut">{t.giu("soPhut")}</label>
          <input id="b-phut" name="so_phut" type="number" className="be-so" min={1} max={BUOI_MAX.soPhut} defaultValue={b?.so_phut ?? ""} />
          <span className="hint">{t.giu("soPhutGoiY")}</span>
        </div>
        <div className="row-actions"><NutGui className="btn btn-secondary">{toi ? t.giu("luuKeHoach") : t.giu("luu")}</NutGui></div>
      </form>
    </HangGap>
  );
}

export async function DsNhatKy({ locale, d }: { locale: string; d: NhatKy }) {
  // BN1: buổi nghỉ nằm cùng danh sách, kể cả khi chưa ghi nhật ký.
  // NC1: đợt nghỉ chung dài nhiều ngày, chỉ liệt kê những ngày câu lạc bộ có buổi.
  const dsNghi = (d.nghi ?? []).filter((n) => !n.chung || coBuoi(d, n.ngay));
  const truong = new Set(dsNghi.filter((n) => n.chung).map((n) => n.ngay));
  const nghi = new Map(dsNghi.map((n) => [n.ngay, n.ly_do]));
  const ngayGhi = new Map(d.buoi.map((b) => [b.ngay, b]));
  const ds = [...new Set([...ngayGhi.keys(), ...nghi.keys()])].sort().reverse();
  if (ds.length === 0) return null;
  const t = await getTranslations({ locale, namespace: "hocKy.buoi" });
  return (
    <HangGap nhom="ca-ky" ten={t.giu(nghi.size > 0 ? "cacBuoiNghi" : "cacBuoi")} tinhTrang={t.giu("soBuoi", { n: ds.length })}>
      <ul className="notice-list">
        {ds.map((ngay) => {
          const b = ngayGhi.get(ngay) ?? { ngay, noi_dung: "", dia_diem: "", so_phut: null };
          const ly = nghi.get(ngay);
          if (ly !== undefined) {
            return (
              <li key={ngay} className="notice-item">
                <p className="notice-text">{t.doan((t, l) => <><strong>{ngayHien(ngay, l)}</strong> ({t(truong.has(ngay) ? "truongNghi" : "daNghi")})</>)}</p>
                {ly && <p className="muted giu-dong">{ly}</p>}
              </li>
            );
          }
          return (
          <li key={b.ngay} className="notice-item">
            <p className="notice-text">{t.doan((t, l) => <><strong>{ngayHien(b.ngay, l)}</strong>{b.ngay > d.hom_nay ? ` (${t("sapToi")})` : ""}</>)}</p>
            {b.noi_dung && <p className="giu-dong">{b.noi_dung}</p>}
            {(b.dia_diem || b.so_phut) && (
              <p className="muted">{t.ghep((t) => [b.dia_diem, b.so_phut ? t("phut", { n: b.so_phut }) : ""].filter(Boolean).join(", "))}</p>
            )}
          </li>
          );
        })}
      </ul>
    </HangGap>
  );
}
