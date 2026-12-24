import { getTranslations, setRequestLocale } from "next-intl/server";
import TrangCan from "@/components/hoc_ky/TrangCan";
import QuanLyThongBaoClb from "@/components/thong_bao_clb/QuanLyThongBaoClb";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docNhapThongBao } from "@/lib/phan_bo/cong_cu_clb";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { docQuanLy } from "@/lib/thong_bao_clb/du_lieu";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

/** NF2: admin trường xem, gửi và xoá thông báo của một CLB (kể cả thông báo của giáo viên khác). */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string; term: string; club: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org, term, club } = await params;
  setRequestLocale(locale);
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "thongBaoClb" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  const khong = <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term) || !UUID.test(club)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const [o, hk, r] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term), docQuanLy(p.rest, club)]);
  if (!o.ok || !o.data || !hk.ok || !hk.data || hk.data.org_id !== o.data.id) return khong;
  if (!r.ok || !r.data) return <TrangCan tieuDe={t("tieuDe")} noiDung={moTaLoi(hh, r.errors[0] ?? { code: "loi_chung", params: {} }, (k) => h.has(k as never))} />;
  if (r.data.org_id !== o.data.id || r.data.term.id !== term) return khong;
  const nhap = await docNhapThongBao(p.rest, club);
  return (
    <QuanLyThongBaoClb nhap={nhap.ok ? nhap.data ?? [] : []} locale={locale} org={org} d={r.data} flash={docFlash(await searchParams)} term={term}
      ve={{ href: hrefCong(locale, `/a/${org}/hoc-ky/${term}/thong-bao-clb`), nhan: t("veDs") }} />
  );
}
