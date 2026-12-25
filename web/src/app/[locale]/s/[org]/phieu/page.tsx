import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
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

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/s/[org]");
}

/** BS3: học sinh in phiếu giải trình của CHÍNH mình (máy chủ chỉ trả phiếu của người gọi). */
export default async function Page({ params }: { params: Promise<{ org: string }> }) {
  const { org } = await params;
  const locale = await getLocale();
  await requirePortal(locale as Locale, "/s/[org]", org);
  const t = await getTranslations({ locale, namespace: "bs3.phieu" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  if (!SLUG.test(org)) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const kq = await docKetQuaCuaToi(p.rest, o.data.id);
  const hk = kq.ok ? kq.data?.hocKy : undefined;
  if (!hk) return <TrangCan tieuDe={t.giu("tieuDe")} noiDung={kq.ok ? t.giu("chuaCongBo") : h.ghep((hh) => moTaLoi(hh as never, kq.errors[0], (k) => h.has(k as never)))} />;
  const r = await docPhieu(p.rest, hk.id, null);
  if (!r.ok || !r.data) return <TrangCan tieuDe={t.giu("tieuDe")} noiDung={h.ghep((hh) => moTaLoi(hh as never, r.errors[0], (k) => h.has(k as never)))} />;
  return (
    <div className="wrap page portal">
      <LienKet className="crumb no-print" href={hrefCong(locale, `/s/${org}/ket-qua`)}>← {t.giu("veCong")}</LienKet>
      <div className="page-head">
        <p className="chi-in">{o.data.name}, {hk.name}</p>
        <h1>{t.giu("tieuDe")}</h1>
        <p className="lede no-print">{t.giu("ledeHocSinh")}</p>
      </div>
      <PhieuView locale={locale} d={r.data} />
    </div>
  );
}
