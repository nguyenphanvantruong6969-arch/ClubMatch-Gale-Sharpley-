import { getTranslations, setRequestLocale } from "next-intl/server";
import TrangCan from "@/components/hoc_ky/TrangCan";
import PortalTabs from "@/components/PortalTabs";
import TinNhanKhach from "@/components/TinNhanKhach";
import DsXemTruoc from "@/components/xem_truoc/DsXemTruoc";
import type { Locale } from "@/i18n/config";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { tabHocSinh } from "@/lib/portal/tab_cong";
import { privateMetadata } from "@/lib/seo";
import { docXemTruoc } from "@/lib/xem_truoc/du_lieu";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/s/[org]");
}

/** XT1: học sinh đọc về câu lạc bộ trước khi đăng ký và đánh dấu riêng. */
export default async function Page({ params }: { params: Promise<{ locale: string; org: string }> }) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  await requirePortal(locale as Locale, "/s/[org]", org);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "xemTruoc" });
  const tc = await getTranslations({ locale, namespace: "congTab" });
  if (!SLUG.test(org)) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const tabs = <PortalTabs nhanVung={tc("label")} muc={tabHocSinh(locale, org, "dangKy", (k) => tc(k as never))} />;
  const d = await docXemTruoc(p.rest, o.data.id);
  const ve = <a className="crumb" href={hrefCong(locale, `/s/${org}`)}>← {t("veDangKy")}</a>;
  if (!d || d.clb.length === 0) {
    return (
      <div className="wrap page portal">
        {tabs}
        {ve}
        <div className="page-head">
          <h1>{t("title")}</h1>
          <p className="lede">{t(d ? "chuaCo" : "chuaMo")}</p>
        </div>
      </div>
    );
  }
  const mo = d.term.phase === "OPEN";
  return (
    <div className="wrap page portal">
      {tabs}
      {ve}
      <div className="page-head">
        <p className="eyebrow">{o.data.name} · {d.term.name}</p>
        <h1>{t("title")}</h1>
        <p className="lede">{t("lede")}</p>
        {mo ? <a className="btn btn-primary" href={`${hrefCong(locale, `/s/${org}`)}#dang-ky`}>{t("denPhieu")}</a> : <p>{t("conDoi")}</p>}
      </div>
      <TinNhanKhach ns={NS_TRANG.xemTruoc}>
        <DsXemTruoc d={d} />
      </TinNhanKhach>
    </div>
  );
}
