import LienKet from "@/components/LienKet";
import { getTranslations, setRequestLocale } from "next-intl/server";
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
  params: Promise<{ locale: string; org: string; club: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org, club } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  const coMa = (k: string) => t.has(k as never);
  const khong = <TrangCan tieuDe={t("khongTimThay.title")} noiDung={t("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(club)) return khong;
  await requirePortal(locale as Locale, "/t/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t(`${p.loi}.title`)} noiDung={t(`${p.loi}.body`)} />;
  const [o, r] = await Promise.all([docOrg(p.rest, org), docHoSo(p.rest, club)]);
  if (!o.ok || !o.data) return khong;
  if (!r.ok || !r.data) return <TrangCan tieuDe={t("hoSo.tieuDe")} noiDung={moTaLoi(tt, r.errors[0], coMa)} />;
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/t/${org}/diem-danh`)}>← {t("hoSo.veDiemDanh")}</LienKet>
      <div className="page-head">
        <h1>{r.data.clb.name}</h1>
        <p className="muted">{t("hoSo.tieuDe")}</p>
        <p><LienKet className="cham" href={hrefCong(locale, `/t/${org}/diem-danh/${club}`)}>{t("hoSo.xemDiemDanh")}</LienKet></p>
      </div>
      <FlashView flash={docFlash(await searchParams)} t={tt} coMa={coMa} nhanGiaiDoan={(g) => tt(`giaiDoanTrongCau.${g}`)} />
      <HoSoClbView locale={locale} org={org} term={r.data.clb.term_id} ve="t" d={r.data} />
    </div>
  );
}
