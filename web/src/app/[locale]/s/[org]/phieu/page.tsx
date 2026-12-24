import LienKet from "@/components/LienKet";
import { getTranslations, setRequestLocale } from "next-intl/server";
import PhieuView from "@/components/bien_ban/PhieuView";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docPhieu } from "@/lib/phan_bo/bien_ban";
import { docKetQuaCuaToi } from "@/lib/phan_bo/cua_toi";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/s/[org]");
}

/** BS3: học sinh in phiếu giải trình của CHÍNH mình (máy chủ chỉ trả phiếu của người gọi). */
export default async function Page({ params }: { params: Promise<{ locale: string; org: string }> }) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  await requirePortal(locale as Locale, "/s/[org]", org);
  const t = await getTranslations({ locale, namespace: "bs3.phieu" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  if (!SLUG.test(org)) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const kq = await docKetQuaCuaToi(p.rest, o.data.id);
  const hk = kq.ok ? kq.data?.hocKy : undefined;
  if (!hk) return <TrangCan tieuDe={t("tieuDe")} noiDung={kq.ok ? t("chuaCongBo") : moTaLoi(hh, kq.errors[0], (k) => h.has(k as never))} />;
  const r = await docPhieu(p.rest, hk.id, null);
  if (!r.ok || !r.data) return <TrangCan tieuDe={t("tieuDe")} noiDung={moTaLoi(hh, r.errors[0], (k) => h.has(k as never))} />;
  return (
    <div className="wrap page portal">
      <LienKet className="crumb no-print" href={hrefCong(locale, `/s/${org}/ket-qua`)}>← {t("veCong")}</LienKet>
      <div className="page-head">
        <p className="chi-in">{o.data.name}, {hk.name}</p>
        <h1>{t("tieuDe")}</h1>
        <p className="lede no-print">{t("ledeHocSinh")}</p>
      </div>
      <PhieuView locale={locale} d={r.data} />
    </div>
  );
}
