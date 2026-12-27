import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import CongCuBuoi from "@/components/cong_cu_clb/CongCuBuoi";
import DiemDanhClbView from "@/components/diem_danh/DiemDanhClbView";
import FlashView from "@/components/hoc_ky/Flash";
import TrangCan from "@/components/hoc_ky/TrangCan";
import PortalTabs from "@/components/PortalTabs";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docBanCanSu, docNhatKy, docThamGiaClb } from "@/lib/phan_bo/cong_cu_clb";
import { docDiemDanhClb } from "@/lib/phan_bo/diem_danh";
import { tabGiaoVien } from "@/lib/portal/tab_cong";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

/** D6: giáo viên CLB điểm danh một CLB. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string; club: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org, club } = await params;
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "diemDanh" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const tc = await getTranslations({ locale, namespace: "congTab" });
  const hh = h.long;
  const coMa = (k: string) => h.has(k as never);
  const khong = <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(club)) return khong;
  await requirePortal(locale as Locale, "/t/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const sp = await searchParams;
  const [o, r] = await Promise.all([docOrg(p.rest, org), docDiemDanhClb(p.rest, club, typeof sp.ngay === "string" ? sp.ngay : "")]);
  if (!o.ok || !o.data) return khong;
  if (!r.ok || !r.data) return <TrangCan tieuDe={t.giu("tieuDe")} noiDung={h.ghep((hh) => moTaLoi(hh as never, r.errors[0], coMa))} />;
  const [nk, ban, tg] = await Promise.all([docNhatKy(p.rest, club), docBanCanSu(p.rest, club), docThamGiaClb(p.rest, club)]);
  const flash = docFlash(sp);
  return (
    <div className="wrap page portal">
      <PortalTabs nhanVung={tc("label")} muc={tabGiaoVien(locale, org, "diemDanh", (k) => tc.giu(k), true)} />
      <LienKet className="crumb" href={hrefCong(locale, `/t/${org}/diem-danh`)}>← {t.giu("veDs")}</LienKet>
      <div className="page-head dau-gon">
        <h1>{r.data.clb.name}</h1>
        {r.data.clb.buoi && <p className="muted">{r.data.clb.buoi}</p>}
      </div>
      <FlashView flash={flash} t={hh} coMa={coMa} />
      <DiemDanhClbView locale={locale} org={org} ve="t" d={r.data} ngay={typeof sp.ngay === "string" ? sp.ngay : ""} nhatKy={nk.ok ? nk.data : null} ban={ban.ok ? ban.data : null}>
        <CongCuBuoi locale={locale} org={org} ve="t" d={r.data} nhatKy={nk.ok ? nk.data : null} ban={ban.ok ? ban.data : null} thamGia={tg.ok ? tg.data : null} />
      </DiemDanhClbView>
    </div>
  );
}
