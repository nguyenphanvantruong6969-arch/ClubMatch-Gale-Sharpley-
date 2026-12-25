import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import ChiTietSuKienView from "@/components/cong_cu_clb/ChiTietSuKienView";
import { ThongBaoForm } from "@/components/cong_cu_clb/chung";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { docChiTietSuKien } from "@/lib/phan_bo/cong_cu_clb";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

/** QL6: một sự kiện (giáo viên CLB). */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string; id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org, id } = await params;
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "hocKy.suKien" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const khong = <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(id)) return khong;
  await requirePortal(locale as Locale, "/t/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const [o, r] = await Promise.all([docOrg(p.rest, org), docChiTietSuKien(p.rest, id)]);
  if (!o.ok || !o.data || !r.ok || !r.data) return khong;
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/t/${org}/su-kien`)}>← {t.giu("veDs")}</LienKet>
      <ThongBaoForm locale={locale} flash={docFlash(await searchParams)} />
      <ChiTietSuKienView locale={locale} org={org} ve="t" d={r.data} />
    </div>
  );
}
