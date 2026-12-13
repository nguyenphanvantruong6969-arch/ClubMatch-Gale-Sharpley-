import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docDanhSachHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { hrefCong } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/a/[org]");
}

/** Trang chủ quản trị (UI2): thay trang "sắp có" bằng lối vào thật tới Học kỳ và Tiến độ. */
export default async function Page({ params }: { params: Promise<{ locale: string; org: string }> }) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  const user = await requirePortal(locale as Locale, "/a/[org]", org);
  const t = await getTranslations({ locale, namespace: "portal" });
  const tGd = await getTranslations({ locale, namespace: "hocKy.giaiDoan" });

  // Đọc tên trường và học kỳ; đọc lỗi thì vẫn hiện trang với lối vào Học kỳ.
  let tenTruong: string | null = null;
  let dsHocKy: { id: string; name: string; phase: string }[] | null = null;
  const p = await layPhien();
  if (!("loi" in p)) {
    const o = await docOrg(p.rest, org);
    if (o.ok && o.data) {
      tenTruong = o.data.name;
      const ds = await docDanhSachHocKy(p.rest, o.data.id);
      if (ds.ok) dsHocKy = ds.data ?? [];
    }
  }
  const hocKy = hrefCong(locale, `/a/${org}/hoc-ky`);
  const ganDay = (dsHocKy ?? []).slice(0, 3);

  return (
    <div className="wrap page portal">
      <div className="page-head">
        <p className="eyebrow">{tenTruong ?? org}</p>
        <h1>{t("admin.title")}</h1>
        <p className="lede">{t("admin.lede")}</p>
      </div>
      <section className="section" aria-labelledby="hk">
        <h2 id="hk">{t("adminHome.hocKyTieuDe")}</h2>
        {dsHocKy === null ? (
          <p className="muted">{t("adminHome.loiDoc")}</p>
        ) : ganDay.length === 0 ? (
          <p className="muted">{t("adminHome.chuaCo")}</p>
        ) : (
          <ul className="term-list">
            {ganDay.map((h) => (
              <li key={h.id} className="term-item">
                <span className="term-name">{h.name}</span>
                <span className="chip">{tGd(h.phase as never)}</span>
                <span className="row-actions">
                  <a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${h.id}`)}>{t("adminHome.mo")}</a>
                  <a className="btn btn-line" href={hrefCong(locale, `/a/${org}/hoc-ky/${h.id}/tien-do`)}>{t("adminHome.tienDo")}</a>
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="row-actions">
          <a className="btn btn-primary" href={hocKy}>{dsHocKy && dsHocKy.length === 0 ? t("adminHome.taoDau") : t("adminHome.tatCa")}</a>
        </p>
      </section>
      <section className="section" aria-labelledby="tk">
        <h2 id="tk">{t("account")}</h2>
        <p className="muted">{user.email}</p>
      </section>
    </div>
  );
}
