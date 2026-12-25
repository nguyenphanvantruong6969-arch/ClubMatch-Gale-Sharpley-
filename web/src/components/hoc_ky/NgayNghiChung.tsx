import NutGui from "@/components/ui/NutGui";
import HangGap from "@/components/cong_cu_clb/HangGap";
import { getTranslations } from "@/i18n/dich_may_chu";
import { baoNgayNghiAction, goNgayNghiAction, themNgayNghiAction } from "@/app/[locale]/a/[org]/hoc-ky/[term]/lich/actions";
import { chiaNgayNghi, coTheGui, guiDuocTheoPha, NGHI_MAX, type NgayNghi } from "@/lib/lich/ngay_nghi";

/** «22/12/2026»: ngắn để khoảng ngày nằm gọn một cột. */
const ngayGon = (iso: string, l: string) => new Intl.DateTimeFormat(l === "en" ? "en-GB" : "vi-VN", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" })
  .format(new Date(`${iso}T00:00:00Z`));

/**
 * NC1: ngày nghỉ chung của cả trường. Mỗi đợt là một hàng kẻ: tên, khoảng ngày, số buổi và số người bị ảnh hưởng, đã gửi tin hay chưa.
 * Thêm không gửi gì; gửi tin và gỡ đều nói trước hệ quả. Đợt đã qua gấp lại.
 */
export default async function NgayNghiChung({ locale, d, moi, an }: {
  locale: string;
  d: { tu: string | null; den: string | null; hom_nay: string; giai_doan: string; ngay_nghi: NgayNghi[] };
  /** Đợt vừa thêm: hàng của nó mở sẵn phần gửi tin để không bị quên. */
  moi: string; an: React.ReactNode;
}) {
  const t = await getTranslations({ locale, namespace: "ngayNghi" });
  const { toi, qua } = chiaNgayNghi(d.ngay_nghi, d.hom_nay);
  const sua = d.giai_doan !== "ARCHIVED";
  const coLich = d.tu !== null;
  const khoang = (n: NgayNghi) => t.ghep((t, l) => n.tu === n.den ? ngayGon(n.tu, l) : t("khoang", { tu: ngayGon(n.tu, l), den: ngayGon(n.den, l) }));
  const dong = (n: NgayNghi, coViec: boolean) => (
    <li key={n.id} className="hang hang-nghi">
      <h3 className="hang-ten giu-dong">{n.ten}</h3>
      <p className="hang-phu hang-cot hang-buoi num">
        <span>{khoang(n)}</span>
        <span>{t.ghep((t) => coLich ? t("anhHuong", { buoi: n.so_buoi, nguoi: n.so_nguoi }) : t("chiNguoi", { nguoi: n.so_nguoi }))}</span>
        <span>{t.giu(n.da_bao ? "daGui" : "chuaGui")}</span>
      </p>
      {coViec && sua && (
        <div className="hang-them">
          <div className="row-actions nn-viec">
            {coTheGui(n, d.giai_doan, d.hom_nay) && (
              <details className="gy-mo" name="nn-viec" open={n.id === moi}>
                <summary>{t.giu("gui")}</summary>
                <form action={baoNgayNghiAction} className="form-grid">
                  {an}<input type="hidden" name="id" value={n.id} />
                  <p>{t.giu("guiHeQua", { nguoi: n.so_nguoi })}</p>
                  <div className="row-actions"><NutGui className="btn btn-secondary">{t.giu("nutGui", { nguoi: n.so_nguoi })}</NutGui></div>
                </form>
              </details>
            )}
            <details className="gy-mo" name="nn-viec">
              <summary>{t.giu("go")}</summary>
              <form action={goNgayNghiAction} className="form-grid">
                {an}<input type="hidden" name="id" value={n.id} />
                <p>{t.giu(n.tu < d.hom_nay ? "goDangNghi" : "goChuaNghi")}</p>
                {n.da_bao && <p>{t.giu("goBaoLai", { nguoi: n.so_da_bao })}</p>}
                <div className="row-actions"><NutGui className="btn btn-secondary">{t.giu("nutGo")}</NutGui></div>
              </form>
            </details>
          </div>
        </div>
      )}
    </li>
  );
  const form = (
    <form action={themNgayNghiAction} className="form-grid">
      {an}
      <div className="field">
        <label htmlFor="nn-ten">{t.giu("ten")}</label>
        <input id="nn-ten" name="ten" type="text" required maxLength={NGHI_MAX.ten} aria-describedby="nn-ten-goi-y" />
        <span id="nn-ten-goi-y" className="hint">{t.giu("tenGoiY")}</span>
      </div>
      <div className="nn-ngay">
        <div className="field">
          <label htmlFor="nn-tu">{t.giu("tu")}</label>
          <input id="nn-tu" name="tu" type="date" required min={d.tu ?? undefined} max={d.den ?? undefined} />
        </div>
        <div className="field">
          <label htmlFor="nn-den">{t.giu("den")}</label>
          <input id="nn-den" name="den" type="date" required min={d.tu && d.tu > d.hom_nay ? d.tu : d.hom_nay} max={d.den ?? undefined} />
        </div>
      </div>
      <div className="row-actions"><NutGui className="btn btn-secondary">{t.giu("them")}</NutGui></div>
    </form>
  );
  return (
    <section className="section" aria-labelledby="ngay-nghi">
      <h2 id="ngay-nghi">{t.giu("tieuDe")}</h2>
      <p className="muted">{t.giu("moTa")}</p>
      {toi.length > 0 && !guiDuocTheoPha(d.giai_doan) && sua && <p className="muted">{t.giu("guiSau")}</p>}
      {toi.length > 0 && <ul className="hang-ds">{toi.map((n) => dong(n, true))}</ul>}
      {sua && (d.ngay_nghi.length === 0 ? form : (
        <details className="gy-mo"><summary>{t.giu("themMo")}</summary>{form}</details>
      ))}
      {qua.length > 0 && (
        <div className="hang-gap-ds nn-qua">
          <HangGap nhom="nn-qua" ten={t.giu("daQua")} tinhTrang={t.giu("soDot", { n: qua.length })}>
            <ul className="hang-ds">{qua.map((n) => dong(n, false))}</ul>
          </HangGap>
        </div>
      )}
    </section>
  );
}
