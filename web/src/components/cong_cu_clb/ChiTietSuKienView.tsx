import NutGui from "@/components/ui/NutGui";
import { getTranslations } from "@/i18n/dich_may_chu";
import { duyetSuKienAction, huySuKienAction, tongKetSuKienAction } from "@/app/[locale]/cong-cu-clb/actions";
import HangGap from "@/components/cong_cu_clb/HangGap";
import { ngayHien, SU_KIEN_MAX, type ChiTietSuKien } from "@/lib/phan_bo/cong_cu_clb";

/** QL6: một sự kiện: admin duyệt, ai đã đăng ký, điểm danh và tổng kết khi tới ngày, huỷ khi cần. */
export default async function ChiTietSuKienView({ locale, org, ve, d }: { locale: string; org: string; ve: "a" | "t"; d: ChiTietSuKien }) {
  const t = await getTranslations({ locale, namespace: "hocKy.suKien" });
  const s = d.su_kien;
  const toiNgay = s.ngay <= d.hom_nay;
  const tongKet = (s.trang_thai === "da_duyet" && toiNgay) || s.trang_thai === "tong_ket";
  const an = (k: string, v: string) => <input type="hidden" name={k} value={v} />;
  const chung = <>{an("locale", locale)}{an("org", org)}{an("term", d.term_id)}{an("id", s.id)}{an("ve", ve)}{an("trang", "chiTiet")}</>;
  const bieuMauTongKet = (
    <form action={tongKetSuKienAction} className="form-grid sk-tk">
      {chung}
      {d.dang_ky.length === 0 ? <p className="muted">{t.giu("chuaAiDangKy")}</p> : (
        <fieldset className="field ds-chon">
          <legend>{t.giu("aiCoMat")}</legend>
          {d.dang_ky.map((x) => (
            <label key={x.membership_id} className="cham">
              <input type="checkbox" name="co_mat" value={x.membership_id} defaultChecked={x.co_mat} />
              <span>{t.doan((t) => <>{x.ten || t("khongTen")} <span className="muted">{x.lop}</span></>)}</span>
            </label>
          ))}
        </fieldset>
      )}
      <div className="field">
        <label htmlFor="tong_ket">{t.giu("tongKetNhan")}</label>
        <textarea id="tong_ket" name="tong_ket" rows={4} maxLength={SU_KIEN_MAX.tongKet} defaultValue={s.tong_ket} />
      </div>
      <div className="row-actions"><NutGui className="btn btn-primary">{t.giu("luuTongKet")}</NutGui></div>
    </form>
  );
  const dsDangKy = (
    <ul className="notice-list ds-chon">
      {d.dang_ky.map((x) => <li key={x.membership_id} className="notice-item"><p>{t.doan((t) => <>{x.ten || t("khongTen")} <span className="muted">{x.lop}</span></>)}</p></li>)}
    </ul>
  );
  return (
    <>
      <div className="page-head">
        <h1>{s.ten}</h1>
        <p className="muted">{s.club_name}</p>
        <p className="lede">{t.ghep((_, l) => [ngayHien(s.ngay, l), s.dia_diem].filter(Boolean).join(", "))}</p>
        <p className="muted">{t.ghep((t) => `${t(`trangThai.${s.trang_thai}`)}${s.ly_do ? `: ${s.ly_do}` : ""}`)}</p>
      </div>
      {s.mo_ta && <p className="giu-dong">{s.mo_ta}</p>}
      <p className="muted">{t.ghep((t) => `${s.so_cho === null ? t("daDangKySo", { n: s.so_dang_ky }) : t("cho", { n: s.so_dang_ky, cho: s.so_cho })}${s.chi_thanh_vien ? `. ${t("chiThanhVien")}` : ""}`)}</p>
      {s.trang_thai === "de_xuat" && d.la_admin && (
        <section className="section" aria-labelledby="duyet">
          <h2 id="duyet">{t.giu("duyetTieuDe")}</h2>
          {/* Hai form riêng: bấm Enter trong ô lý do chỉ gửi được «từ chối», không bao giờ duyệt. */}
          <form action={duyetSuKienAction} className="row-actions">
            {chung}<input type="hidden" name="dong_y" value="1" />
            <NutGui className="btn btn-primary">{t.giu("duyet")}</NutGui>
          </form>
          <div className="hang-gap-ds">
            <HangGap nhom="duyet" ten={t.giu("tuChoi")}>
              <form action={duyetSuKienAction} className="form-grid">
                {chung}<input type="hidden" name="dong_y" value="0" />
                <div className="field">
                  <label htmlFor="lydo">{t.giu("lyDoTuChoi")}</label>
                  <input id="lydo" name="ly_do" type="text" required maxLength={SU_KIEN_MAX.lyDo} />
                </div>
                <div className="row-actions"><NutGui className="btn btn-secondary">{t.giu("tuChoi")}</NutGui></div>
              </form>
            </HangGap>
          </div>
        </section>
      )}
      {tongKet ? (
        <section className="section" aria-labelledby="tk">
          <h2 id="tk">{t.giu("tongKetTieuDe")}</h2>
          {s.trang_thai === "tong_ket" ? (
            <>
              <p>{t.giu("coMat", { n: d.dang_ky.filter((x) => x.co_mat).length, m: d.dang_ky.length })}</p>
              {s.tong_ket && <p className="giu-dong">{s.tong_ket}</p>}
              <div className="hang-gap-ds">
                <HangGap nhom="tk" ten={t.giu("suaTongKet")}>{bieuMauTongKet}</HangGap>
              </div>
            </>
          ) : bieuMauTongKet}
        </section>
      ) : d.dang_ky.length > 0 && (
        <div className="hang-gap-ds">
          {d.dang_ky.length > 8 ? (
            <HangGap nhom="dk" ten={t.giu("daDangKyTieuDe")} tinhTrang={String(d.dang_ky.length)}>{dsDangKy}</HangGap>
          ) : (
            <section aria-labelledby="dk">
              <h2 id="dk">{t.giu("daDangKyTieuDe")}</h2>
              {dsDangKy}
            </section>
          )}
        </div>
      )}
      {(s.trang_thai === "de_xuat" || s.trang_thai === "da_duyet") && (
        <details className="gy-mo">
          <summary>{t.giu("huyTieuDe")}</summary>
          <form action={huySuKienAction} className="form-grid">
            {chung}
            <div className="field">
              <label htmlFor="ly-huy">{t.giu("lyDoHuy")}</label>
              <input id="ly-huy" name="ly_do" type="text" required maxLength={SU_KIEN_MAX.lyDo} />
              <span className="hint">{t.giu("huyGoiY")}</span>
            </div>
            <div className="row-actions"><NutGui className="btn btn-secondary">{t.giu("huyNut")}</NutGui></div>
          </form>
        </details>
      )}
    </>
  );
}
