import { getTranslations, setRequestLocale } from "next-intl/server";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docPhuHuynhCuaEm, hienMa } from "@/lib/phu_huynh/du_lieu";
import { docFlash, hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";
import { goPhuHuynhAction, huyMaAction, taoMaAction } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/s/[org]");
}

/** D5: học sinh tạo mã cho phụ huynh, xem mã còn hiệu lực, xem và gỡ phụ huynh đã liên kết. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org } = await params;
  const flash = docFlash(await searchParams);
  setRequestLocale(locale);
  await requirePortal(locale as Locale, "/s/[org]", org);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "phuHuynhEm" });
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  if (!SLUG.test(org)) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const r = await docPhuHuynhCuaEm(p.rest, o.data.id);
  if (!r.ok || !r.data) return <TrangCan tieuDe={t("tieuDe")} noiDung={moTaLoi(hh, r.errors[0] ?? { code: "loi_chung", params: {} }, (k) => h.has(k as never))} />;
  const { ma, phu_huynh } = r.data;
  const ngay = (s: string | null) => (s ? new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(s)) : "");
  const trangPh = getPathname({ href: "/parent", locale: locale as Locale });
  const an = (ten: string, v: string) => <input type="hidden" name={ten} value={v} />;
  return (
    <div className="wrap page portal">
      <a className="crumb" href={hrefCong(locale, `/s/${org}/ket-qua`)}>← {t("veKetQua")}</a>
      <div className="page-head">
        <p className="eyebrow">{o.data.name}</p>
        <h1>{t("tieuDe")}</h1>
        <p className="lede">{t("lede")}</p>
      </div>
      <FlashView flash={flash} t={hh} coMa={(k) => h.has(k as never)} nhanGiaiDoan={(g) => hh(`giaiDoan.${g}`)} />
      <div className="hai-cot">
      <div className="cot-chinh">
      <section className="section" aria-labelledby="ma">
        <h2 id="ma">{t("ma.tieuDe")}</h2>
        <ol>
          <li>{t("ma.buoc1")}</li>
          <li>{t("ma.buoc2", { trang: trangPh })}</li>
          <li>{t("ma.buoc3")}</li>
        </ol>
        {ma.length > 0 && (
          <ul className="notice-list">
            {ma.map((m) => (
              <li key={m.id} className="notice-item">
                <p className="notice-text"><strong className="invite-code">{hienMa(m.ma)}</strong></p>
                <p className="muted">{t("ma.hetHan", { ngay: ngay(m.het_han) })}</p>
                <form action={huyMaAction} className="row-actions">
                  {an("locale", locale)}{an("org", org)}{an("id", m.id)}
                  <button type="submit" className="btn btn-secondary btn-small">{t("ma.huy")}</button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <form action={taoMaAction} className="row-actions">
          {an("locale", locale)}{an("org", org)}
          <button type="submit" className="btn btn-primary" disabled={ma.length >= 5}>{t("ma.tao")}</button>
        </form>
        {ma.length >= 5 && <p className="hint">{t("ma.toiDa")}</p>}
      </section>
      </div>
      <div className="cot-phu">
      <section className="section" aria-labelledby="ds">
        <h2 id="ds">{t("ds.tieuDe")}</h2>
        {phu_huynh.length === 0 ? (
          <p className="muted">{t("ds.rong")}</p>
        ) : (
          <ul className="notice-list">
            {phu_huynh.map((x) => (
              <li key={x.user_id} className="notice-item">
                <p className="notice-text"><strong>{x.ten || x.email || t("ds.khongTen")}</strong>{x.ten && x.email ? <span className="muted"> · {x.email}</span> : null}</p>
                {x.tu && <p className="muted">{t("ds.tu", { ngay: ngay(x.tu) })}</p>}
                <form action={goPhuHuynhAction} className="row-actions">
                  {an("locale", locale)}{an("org", org)}{an("phu_huynh", x.user_id)}{an("hoc_sinh", p.uid)}
                  <button type="submit" className="btn btn-secondary btn-small">{t("ds.go")}</button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <ThongBao loai="info" tieuDe={t("ds.thay")} />
      </section>
      </div>
      </div>
    </div>
  );
}
