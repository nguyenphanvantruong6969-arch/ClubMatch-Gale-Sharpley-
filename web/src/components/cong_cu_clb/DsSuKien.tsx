import ONgay from "@/components/bieu_mau/ONgay";
import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getTranslations } from "@/i18n/dich_may_chu";
import { deXuatSuKienAction } from "@/app/[locale]/cong-cu-clb/actions";
import HangGap from "@/components/cong_cu_clb/HangGap";
import { ngayHien, SU_KIEN_MAX, type QuanLySuKien } from "@/lib/phan_bo/cong_cu_clb";
import { moChoGiaiDoan } from "@/lib/phan_bo/danh_sach_cho";

/** QL6: danh sách sự kiện của học kỳ (đề xuất chờ duyệt lên đầu) và form đề xuất. Dùng chung giáo viên / admin. */
export default async function DsSuKien({ locale, org, ve, d, href }: {
  locale: string; org: string; ve: "a" | "t"; d: QuanLySuKien; href: (id: string) => string;
}) {
  const t = await getTranslations({ locale, namespace: "hocKy.suKien" });
  const an = (k: string, v: string) => <input type="hidden" name={k} value={v} />;
  // Đang cần việc (chờ duyệt, sắp tới, chờ tổng kết) hiện trước; việc đã xong gấp lại.
  const xong = (s: QuanLySuKien["su_kien"][number]) => s.trang_thai === "tong_ket" || s.trang_thai === "huy" || (s.trang_thai === "tu_choi" && s.ngay < d.hom_nay);
  const dangLo = d.su_kien.filter((s) => !xong(s));
  const daXong = d.su_kien.filter(xong);
  const hang = (s: QuanLySuKien["su_kien"][number]) => (
    <li key={s.id} className="notice-item hang-viec hang-su-kien">
      <div>
        <p className="notice-text"><LienKet className="cham" href={href(s.id)}><strong>{s.ten}</strong></LienKet></p>
        <p className="muted">{t.ghep((_, l) => [ngayHien(s.ngay, l), s.dia_diem, s.club_name].filter(Boolean).join(", "))}</p>
      </div>
      <p className="muted">{t.ghep((t) => `${t(`trangThai.${s.trang_thai}`)}${s.trang_thai === "da_duyet" ? `, ${t("daDangKySo", { n: s.so_dang_ky })}` : ""}`)}</p>
    </li>
  );
  return (
    <>
      {d.su_kien.length === 0 && <p>{t.giu("chuaCo")}</p>}
      {dangLo.length > 0 && <ul className="notice-list">{dangLo.map(hang)}</ul>}
      {daXong.length > 0 && (
        <div className="hang-gap-ds ds-rong">
          <HangGap nhom="su-kien" ten={t.giu("daXong")} tinhTrang={String(daXong.length)}>
            <ul className="notice-list">{daXong.map(hang)}</ul>
          </HangGap>
        </div>
      )}
      {moChoGiaiDoan(d.term.phase) && d.clb.length > 0 && (
        <section className="section" aria-label={t("deXuat")}>
          <details className="gy-mo" open={d.su_kien.length === 0}>
          <summary>{t.giu("deXuat")}</summary>
          <p className="muted">{t.giu("deXuatMoTa")}</p>
          <form action={deXuatSuKienAction} className="form-grid">
            {an("locale", locale)}{an("org", org)}{an("term", d.term.id)}{an("ve", ve)}{an("trang", "suKien")}
            <div className="field">
              <label htmlFor="sk-clb">{t.giu("clb")}</label>
              <select id="sk-clb" name="club_moi" required>{d.clb.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            </div>
            <div className="field">
              <label htmlFor="sk-ten">{t.giu("ten")}</label>
              <input id="sk-ten" name="ten" type="text" placeholder={t("tenViDu")} required maxLength={SU_KIEN_MAX.ten} />
            </div>
            <div className="o-ngan">
              <div className="field">
                <label htmlFor="sk-ngay">{t.giu("ngay")}</label>
                <ONgay id="sk-ngay" name="ngay" required min={d.hom_nay} />
              </div>
              <div className="field">
                <label htmlFor="sk-phut">{t.giu("soPhut")}</label>
                <input id="sk-phut" name="so_phut" type="number" min={1} max={SU_KIEN_MAX.soPhut} />
              </div>
              <div className="field">
                <label htmlFor="sk-cho">{t.giu("soCho")}</label>
                <input id="sk-cho" name="so_cho" type="number" min={1} max={SU_KIEN_MAX.soCho} />
                <span className="hint">{t.giu("soChoGoiY")}</span>
              </div>
            </div>
            <div className="field">
              <label htmlFor="sk-dd">{t.giu("diaDiem")}</label>
              <input id="sk-dd" name="dia_diem" type="text" placeholder={t("diaDiemViDu")} maxLength={SU_KIEN_MAX.diaDiem} />
            </div>
            <div className="field">
              <label htmlFor="sk-mt">{t.giu("moTa")}</label>
              <textarea id="sk-mt" name="mo_ta" rows={3} maxLength={SU_KIEN_MAX.moTa} />
            </div>
            <label className="cham"><input type="checkbox" name="chi_thanh_vien" value="1" /> {t.giu("chiThanhVien")}</label>
            <div className="row-actions"><NutGui className="btn btn-primary">{t.giu("guiDeXuat")}</NutGui></div>
          </form>
          </details>
        </section>
      )}
    </>
  );
}
