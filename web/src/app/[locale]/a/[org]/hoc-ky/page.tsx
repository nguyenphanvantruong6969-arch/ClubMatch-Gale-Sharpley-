import { getTranslations, setRequestLocale } from "next-intl/server";
import FlashView from "@/components/hoc_ky/Flash";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docDanhSachHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { docFlash, hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { saoChepHocKyAction, taoHocKy } from "./actions";

export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const tb = await getTranslations({ locale, namespace: "bs4" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  if (!SLUG.test(org)) return <TrangCan tieuDe={t("khongTimThay.title")} noiDung={t("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t(`${p.loi}.title`)} noiDung={t(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={t("khongTimThay.title")} noiDung={t("khongTimThay.body")} />;
  const ds = await docDanhSachHocKy(p.rest, o.data.id);
  const flash = docFlash(await searchParams);
  const dsHocKy = ds.data ?? [];
  return (
    <div className="wrap page portal">
      <div className="page-head">
        <p className="eyebrow">{o.data.name}</p>
        <h1>{t("admin.title")}</h1>
        <p className="lede">{t("admin.lede")}</p>
      </div>
      <FlashView flash={flash} t={tt} coMa={(k) => t.has(k as never)} nhanGiaiDoan={(g) => t(`giaiDoan.${g}` as never)} />
      {dsHocKy.length > 1 && (
        <p><a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/so-sanh`)}>{tb("lienKet")}</a></p>
      )}
      <section className="section" aria-labelledby="ds">
        <h2 id="ds">{t("admin.danhSach")}</h2>
        {dsHocKy.length === 0 ? (
          <p className="muted">{t("admin.chuaCo")}</p>
        ) : (
          <ul className="term-list">
            {dsHocKy.map((h) => (
              <li key={h.id} className="term-item">
                <span className="term-name">{h.name}</span>
                <span className="chip">{t(`giaiDoan.${h.phase}` as never)}</span>
                <a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${h.id}`)}>{t("admin.mo")}</a>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="section" aria-labelledby="tao">
        <h2 id="tao">{t("admin.taoTieuDe")}</h2>
        <form action={taoHocKy} className="form-grid">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="org" value={org} />
          <input type="hidden" name="orgId" value={o.data.id} />
          <div className="field">
            <label htmlFor="ten">{t("admin.tenLabel")}</label>
            <input id="ten" name="ten" type="text" required maxLength={200} />
            <span className="hint">{t("admin.tenHint")}</span>
          </div>
          <div className="row-actions"><button className="btn btn-primary" type="submit">{t("admin.taoNut")}</button></div>
        </form>
      </section>
      {dsHocKy.length > 0 && (
        <section className="section" aria-labelledby="sc">
          <h2 id="sc">{t("admin.saoChepTieuDe")}</h2>
          <p className="muted">{t("admin.saoChepMoTa")}</p>
          <form action={saoChepHocKyAction} className="form-grid">
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="org" value={org} />
            <div className="field">
              <label htmlFor="nguon">{t("admin.nguonLabel")}</label>
              <select id="nguon" name="nguon" required>
                {dsHocKy.map((h) => (<option key={h.id} value={h.id}>{h.name}</option>))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="ten2">{t("admin.tenLabel")}</label>
              <input id="ten2" name="ten" type="text" required maxLength={200} />
            </div>
            <div className="row-actions"><button className="btn btn-secondary" type="submit">{t("admin.saoChepNut")}</button></div>
          </form>
        </section>
      )}
    </div>
  );
}
