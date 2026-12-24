import LienKet from "@/components/LienKet";
import { getTranslations, setRequestLocale } from "next-intl/server";
import DanhSachXepView from "@/components/danh_sach/DanhSachXepView";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docDanhSach, docLoc, type KieuDanhSach } from "@/lib/phan_bo/danh_sach";
import { hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

/** C5: admin xem, in, tải Excel danh sách CLB và danh sách lớp của lần xếp đã chọn (trước khi công bố cũng được). */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org, term } = await params;
  setRequestLocale(locale);
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "danhSach" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  const khong = <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const [o, hk] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !hk.ok || !hk.data || hk.data.org_id !== o.data.id) return khong;
  const r = await docDanhSach(p.rest, term);
  if (!r.ok || !r.data) return <TrangCan tieuDe={t("tieuDe")} noiDung={moTaLoi(hh, r.errors[0], (k) => h.has(k as never))} />;
  const sp = await searchParams;
  const kieu: KieuDanhSach = sp.kieu === "lop" ? "lop" : "clb";
  const goc = hrefCong(locale, `/a/${org}/hoc-ky/${term}/danh-sach`);
  return (
    <div className="wrap page portal">
      <LienKet className="crumb no-print" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>← {hk.data.name}</LienKet>
      <div className="page-head">
        <p className="chi-in">{o.data.name}, {hk.data.name}</p>
        <h1>{t("tieuDe")}</h1>
      </div>
      <DanhSachXepView locale={locale} d={r.data} kieu={kieu} goc={goc} loc={docLoc(sp)} />
    </div>
  );
}
