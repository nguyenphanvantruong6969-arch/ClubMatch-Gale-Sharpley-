import { getTranslations, setRequestLocale } from "next-intl/server";
import DiemDanhClbView from "@/components/diem_danh/DiemDanhClbView";
import FlashView from "@/components/hoc_ky/Flash";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docDiemDanhClb } from "@/lib/phan_bo/diem_danh";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

/** D6: giáo viên CLB điểm danh một CLB. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string; club: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org, club } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "diemDanh" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  const coMa = (k: string) => h.has(k as never);
  const khong = <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(club)) return khong;
  await requirePortal(locale as Locale, "/t/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const [o, r] = await Promise.all([docOrg(p.rest, org), docDiemDanhClb(p.rest, club)]);
  if (!o.ok || !o.data) return khong;
  if (!r.ok || !r.data) return <TrangCan tieuDe={t("tieuDe")} noiDung={moTaLoi(hh, r.errors[0], coMa)} />;
  const sp = await searchParams;
  const flash = docFlash(sp);
  return (
    <div className="wrap page portal">
      <a className="crumb" href={hrefCong(locale, `/t/${org}/diem-danh`)}>← {t("veDs")}</a>
      <div className="page-head">
        <p className="eyebrow">{o.data.name} · {r.data.term.name}{r.data.clb.buoi ? ` · ${r.data.clb.buoi}` : ""}</p>
        <h1>{r.data.clb.name}</h1>
      </div>
      <FlashView flash={flash} t={hh} coMa={coMa} nhanGiaiDoan={(g) => hh(`giaiDoan.${g}`)} />
      <DiemDanhClbView locale={locale} org={org} ve="t" d={r.data} ngay={typeof sp.ngay === "string" ? sp.ngay : ""} />
    </div>
  );
}
