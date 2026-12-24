import LienKet from "@/components/LienKet";
import { getTranslations, setRequestLocale } from "next-intl/server";
import HoSoClbView from "@/components/ho_so/HoSoClbView";
import FlashView from "@/components/hoc_ky/Flash";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docHoSo } from "@/lib/phan_bo/ho_so";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

/** QL2: hồ sơ một CLB, nhìn từ học kỳ đang xem (admin nối / tách được). */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string; term: string; club: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org, term, club } = await params;
  setRequestLocale(locale);
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  const coMa = (k: string) => t.has(k as never);
  const khong = <TrangCan tieuDe={t("khongTimThay.title")} noiDung={t("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term) || !UUID.test(club)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t(`${p.loi}.title`)} noiDung={t(`${p.loi}.body`)} />;
  const [o, r] = await Promise.all([docOrg(p.rest, org), docHoSo(p.rest, club)]);
  if (!o.ok || !o.data) return khong;
  if (!r.ok || !r.data) return <TrangCan tieuDe={t("hoSo.tieuDe")} noiDung={moTaLoi(tt, r.errors[0], coMa)} />;
  if (r.data.clb.term_id !== term) return khong;
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/tinh-hinh-clb`)}>← {[t("hoSo.veTinhHinh"), r.data.ky.find((k) => k.term_id === term)?.term_name].filter(Boolean).join(", ")}</LienKet>
      <div className="page-head">
        <h1>{r.data.clb.name}</h1>
        <p className="muted">{t("hoSo.tieuDe")}</p>
        <p><LienKet className="cham" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/diem-danh/${club}`)}>{t("hoSo.xemDiemDanh")}</LienKet></p>
      </div>
      <FlashView flash={docFlash(await searchParams)} t={tt} coMa={coMa} nhanGiaiDoan={(g) => tt(`giaiDoanTrongCau.${g}`)} />
      <HoSoClbView locale={locale} org={org} term={term} ve="a" d={r.data} />
    </div>
  );
}
