import { ngayGio } from "@/i18n/ngay_gio";
import NutGui from "@/components/ui/NutGui";
import { getTranslations } from "@/i18n/dich_may_chu";
import TrangThai from "@/components/ui/TrangThai";
import HopDuKien from "@/components/ui/HopDuKien";
import type { DonChoPa } from "@/lib/truong/dang_ky";
import { duyetDonAction, tuChoiDonAction } from "@/app/[locale]/super/actions";

/** Địa chỉ thư dài thì xuống dòng ở "@" trước, không cắt giữa tên miền. */
const thu = (e: string) => { const i = e.indexOf("@"); return i < 0 ? e : <>{e.slice(0, i)}<wbr />{e.slice(i)}</>; };

/** D7: các đơn đăng ký trường đang chờ, trên trang quản trị nền tảng. Mỗi đơn: duyệt (có thể sửa đường dẫn) hoặc từ chối kèm lý do. */
export default async function DonDangKyPa({ locale, don }: { locale: string; don: DonChoPa[] }) {
  const t = await getTranslations({ locale, namespace: "dangKyTruong" });
  const ngay = ngayGio(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  return (
    <section className="section" aria-labelledby="don-truong">
      <h2 id="don-truong">{t.giu("pa.tieuDe")}</h2>
      {don.length === 0 ? (
        <p className="muted">{t.giu("pa.rong")}</p>
      ) : (
        <ul className="notice-list don-ds">
          {don.map((d) => (
            <li key={d.id} className="notice-item">
              <h3>{d.ten_truong}</h3>
              <p className={`notice notice-td tt-gon ${d.nguoi_nop.email_xac_minh ? "notice-ok" : "notice-canh"}`}>
                {d.nguoi_nop.email_xac_minh ? <TrangThai kieu="dat">{t.giu("pa.emailDaXacMinh")}</TrangThai> : <TrangThai kieu="canh">{t.giu("pa.emailChuaXacMinh")}</TrangThai>}
              </p>
              <HopDuKien nhom={[
                [{ nhan: t.giu("pa.tinh"), gia: d.tinh }, { nhan: t.giu("pa.soHocSinh"), gia: t.giu("pa.khoang", { so: d.so_hoc_sinh }) }],
                [
                  { nhan: t.giu("pa.nguoiNop"), gia: d.nguoi_nop.ten || t.giu("pa.chuaCoTen") }, { nhan: t.giu("pa.chucVu"), gia: d.chuc_vu },
                  { nhan: t.giu("pa.email"), ca: true, gia: thu(d.nguoi_nop.email) },
                ],
                [{ nhan: t.giu("pa.guiLuc"), ca: true, gia: ngay.giu(d.created_at) }, ...(d.ghi_chu ? [{ nhan: t.giu("pa.ghiChu"), ca: true, gia: d.ghi_chu }] : [])],
              ]} />
              <details className="gy-mo" name="don">
              <summary aria-label={`${t("pa.xuLy")}: ${d.ten_truong}`}>{t.giu("pa.xuLy")}</summary>
              <form action={duyetDonAction} className="consent-form">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="id" value={d.id} />
                <div className="field">
                  <label htmlFor={`slug-${d.id}`}>{t.giu("pa.slug")}</label>
                  <input id={`slug-${d.id}`} name="slug" type="text" defaultValue={d.slug} maxLength={63} pattern="[a-z0-9][a-z0-9\-]{1,62}"
                  autoCapitalize="none" spellCheck={false} />
                </div>
                <NutGui className="btn btn-primary">{t.giu("pa.duyet")}</NutGui>
              </form>
              <form action={tuChoiDonAction} className="consent-form">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="id" value={d.id} />
                <div className="field">
                  <label htmlFor={`ly-do-${d.id}`}>{t.giu("pa.lyDo")}</label>
                  <input id={`ly-do-${d.id}`} name="ly_do" type="text" required maxLength={500} />
                </div>
                <NutGui className="btn btn-secondary">{t.giu("pa.tuChoi")}</NutGui>
              </form>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
