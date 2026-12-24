import LienKet from "@/components/LienKet";
import { getTranslations, setRequestLocale } from "next-intl/server";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

import BaoCaoView from "@/components/bien_ban/BaoCaoView";
import { baoCaoTongHop } from "@/lib/phan_bo/bien_ban";
import { docCongBang, lanTuUrl } from "@/lib/phan_bo/cong_bang";
import { docTongQuanCho } from "@/lib/phan_bo/danh_sach_cho";
import { docKhieuNaiAdmin } from "@/lib/phan_bo/khieu_nai";
import { docThongKe } from "@/lib/phan_bo/phan_hoi";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

/** BS3: báo cáo tổng hợp học kỳ (admin): ghép D1 (công bằng), C6 (chờ), C4 (khiếu nại), C3 (phản hồi). Chỉ đọc. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org, term } = await params;
  setRequestLocale(locale);
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  const khong = <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const [o, hk] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !hk.ok || !hk.data || hk.data.org_id !== o.data.id) return khong;

  const t = await getTranslations({ locale, namespace: "bs3.baoCao" });
  const [cb, cho, kn, ph] = await Promise.all([
    docCongBang(p.rest, term, lanTuUrl((await searchParams).lan, UUID)), docTongQuanCho(p.rest, term), docKhieuNaiAdmin(p.rest, term), docThongKe(p.rest, term),
  ]);
  if (!cb.ok || !cb.data) return <TrangCan tieuDe={t("tieuDe")} noiDung={moTaLoi(hh, cb.errors[0], (k) => h.has(k as never))} />;
  const b = baoCaoTongHop(cb.data, cho.ok ? cho.data ?? [] : [], kn.ok ? kn.data ?? [] : [], ph.ok ? ph.data : null);
  return (
    <div className="wrap page portal">
      <LienKet className="crumb no-print" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>← {hk.data.name}</LienKet>
      <div className="page-head">
        <p className="chi-in">{o.data.name}, {hk.data.name}</p>
        <h1>{t("tieuDe")}</h1>
      </div>
      <BaoCaoView locale={locale} tenHocKy={hk.data.name} b={b} chinhThuc={cb.data.run.chosen} />
    </div>
  );
}
