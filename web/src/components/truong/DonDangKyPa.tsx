import NutGui from "@/components/ui/NutGui";
import { getTranslations } from "@/i18n/dich_may_chu";
import type { DonChoPa } from "@/lib/truong/dang_ky";
import { duyetDonAction, tuChoiDonAction } from "@/app/[locale]/super/actions";

/** D7: các đơn đăng ký trường đang chờ, trên trang quản trị nền tảng. Mỗi đơn: duyệt (có thể sửa đường dẫn) hoặc từ chối kèm lý do. */
export default async function DonDangKyPa({ locale, don }: { locale: string; don: DonChoPa[] }) {
  const t = await getTranslations({ locale, namespace: "dangKyTruong" });
  const ngay = (s: string) => new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(s));
  return (
    <section className="section" aria-labelledby="don-truong">
      <h2 id="don-truong">{t.giu("pa.tieuDe")}</h2>
      {don.length === 0 ? (
        <p className="muted">{t.giu("pa.rong")}</p>
      ) : (
        <ul className="notice-list">
          {don.map((d) => (
            <li key={d.id} className="notice-item">
              <p className="notice-text"><strong>{d.ten_truong}</strong> <span className="muted">{d.tinh}</span></p>
              <p>
                {t("pa.nguoiNop", { ten: d.nguoi_nop.ten || d.nguoi_nop.email, email: d.nguoi_nop.email, chuc_vu: d.chuc_vu })}{" "}
                <strong data-xac-minh={d.nguoi_nop.email_xac_minh ? "co" : "chua"}>
                  {d.nguoi_nop.email_xac_minh ? `✓ ${t("pa.emailDaXacMinh")}` : `⚠ ${t("pa.emailChuaXacMinh")}`}
                </strong>
              </p>
              <p className="muted">{t.giu("pa.chiTiet", { so: d.so_hoc_sinh, ngay: ngay(d.created_at) })}</p>
              {d.ghi_chu && <p className="muted">{d.ghi_chu}</p>}
              <details className="gy-mo" name="don">
              <summary aria-label={`${t("pa.xuLy")}: ${d.ten_truong}`}>{t.giu("pa.xuLy")}</summary>
              <form action={duyetDonAction} className="row-actions">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="id" value={d.id} />
                <label className="visually-hidden" htmlFor={`slug-${d.id}`}>{t.giu("pa.slug")}</label>
                <input id={`slug-${d.id}`} name="slug" type="text" defaultValue={d.slug} maxLength={63} pattern="[a-z0-9][a-z0-9\-]{1,62}"
                  autoCapitalize="none" spellCheck={false} />
                <NutGui className="btn btn-primary">{t.giu("pa.duyet")}</NutGui>
              </form>
              <form action={tuChoiDonAction} className="row-actions">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="id" value={d.id} />
                <label className="visually-hidden" htmlFor={`ly-do-${d.id}`}>{t.giu("pa.lyDo")}</label>
                <input id={`ly-do-${d.id}`} name="ly_do" type="text" required maxLength={500} placeholder={t("pa.lyDo")} />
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
