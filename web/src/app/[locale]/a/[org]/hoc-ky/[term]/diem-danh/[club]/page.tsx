import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import CongCuBuoi from "@/components/cong_cu_clb/CongCuBuoi";
import DiemDanhClbView from "@/components/diem_danh/DiemDanhClbView";
import FlashView from "@/components/hoc_ky/Flash";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docBanCanSu, docNhatKy, docThamGiaClb } from "@/lib/phan_bo/cong_cu_clb";
import { docDiemDanhClb } from "@/lib/phan_bo/diem_danh";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

/** D6: admin điểm danh hoặc xem một CLB (cùng giao diện với giáo viên). */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string; term: string; club: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org, term, club } = await params;
  const locale = await getLocale();
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "diemDanh" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const hh = h.long;
  const coMa = (k: string) => h.has(k as never);
  const khong = <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term) || !UUID.test(club)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const sp = await searchParams;
  const [o, r] = await Promise.all([docOrg(p.rest, org), docDiemDanhClb(p.rest, club, typeof sp.ngay === "string" ? sp.ngay : "")]);
  if (!o.ok || !o.data) return khong;
  if (!r.ok || !r.data) return <TrangCan tieuDe={t.giu("tieuDe")} noiDung={h.ghep((hh) => moTaLoi(hh as never, r.errors[0], coMa))} />;
  if (r.data.term.id !== term) return khong;
  const [nk, ban, tg] = await Promise.all([docNhatKy(p.rest, club), docBanCanSu(p.rest, club), docThamGiaClb(p.rest, club)]);
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/diem-danh`)}>← {t.giu("veDs")}, {r.data.term.name}</LienKet>
      <div className="page-head dau-gon">
        <h1>{r.data.clb.name}</h1>
        {r.data.clb.buoi && <p className="muted">{r.data.clb.buoi}</p>}
      </div>
      <FlashView flash={docFlash(sp)} t={hh} coMa={coMa} />
      <DiemDanhClbView locale={locale} org={org} ve="a" d={r.data} ngay={typeof sp.ngay === "string" ? sp.ngay : ""} nhatKy={nk.ok ? nk.data : null} ban={ban.ok ? ban.data : null}>
        <CongCuBuoi locale={locale} org={org} ve="a" d={r.data} nhatKy={nk.ok ? nk.data : null} ban={ban.ok ? ban.data : null} thamGia={tg.ok ? tg.data : null} />
      </DiemDanhClbView>
    </div>
  );
}
