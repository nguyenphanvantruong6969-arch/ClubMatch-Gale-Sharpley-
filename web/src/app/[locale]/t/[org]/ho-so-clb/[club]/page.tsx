import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import HoSoClbView from "@/components/ho_so/HoSoClbView";
import FlashView from "@/components/hoc_ky/Flash";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docHoSo } from "@/lib/phan_bo/ho_so";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

/** QL2: giáo viên CLB xem hồ sơ CLB mình phụ trách và viết ghi chú bàn giao. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string; club: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org, club } = await params;
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const tt = t.long;
  const coMa = (k: string) => t.has(k as never);
  const khong = <TrangCan tieuDe={t.giu("khongTimThay.title")} noiDung={t.giu("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(club)) return khong;
  await requirePortal(locale as Locale, "/t/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t.giu(`${p.loi}.title`)} noiDung={t.giu(`${p.loi}.body`)} />;
  const [o, r] = await Promise.all([docOrg(p.rest, org), docHoSo(p.rest, club)]);
  if (!o.ok || !o.data) return khong;
  if (!r.ok || !r.data) return <TrangCan tieuDe={t.giu("hoSo.tieuDe")} noiDung={t.ghep((tt) => moTaLoi(tt as never, r.errors[0], coMa))} />;
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/t/${org}/diem-danh`)}>← {t.giu("hoSo.veDiemDanh")}</LienKet>
      <div className="page-head">
        <h1>{r.data.clb.name}</h1>
        <p className="muted">{t.giu("hoSo.tieuDe")}</p>
        <p><LienKet className="cham" href={hrefCong(locale, `/t/${org}/diem-danh/${club}`)}>{t.giu("hoSo.xemDiemDanh")}</LienKet></p>
      </div>
      <FlashView flash={docFlash(await searchParams)} t={tt} coMa={coMa} />
      <HoSoClbView locale={locale} org={org} term={r.data.clb.term_id} ve="t" d={r.data} />
    </div>
  );
}
