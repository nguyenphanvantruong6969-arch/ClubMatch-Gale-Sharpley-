import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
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
  params: Promise<{ org: string; term: string; club: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org, term, club } = await params;
  const locale = await getLocale();
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "thongBaoClb" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const khong = <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term) || !UUID.test(club)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const [o, hk, r] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term), docQuanLy(p.rest, club)]);
  if (!o.ok || !o.data || !hk.ok || !hk.data || hk.data.org_id !== o.data.id) return khong;
  if (!r.ok || !r.data) return <TrangCan tieuDe={t.giu("tieuDe")} noiDung={h.ghep((hh) => moTaLoi(hh as never, r.errors[0] ?? { code: "loi_chung", params: {} }, (k) => h.has(k as never)))} />;
  if (r.data.org_id !== o.data.id || r.data.term.id !== term) return khong;
  const nhap = await docNhapThongBao(p.rest, club);
  return (
    <QuanLyThongBaoClb nhap={nhap.ok ? nhap.data ?? [] : []} locale={locale} org={org} d={r.data} flash={docFlash(await searchParams)} term={term}
      ve={{ href: hrefCong(locale, `/a/${org}/hoc-ky/${term}/thong-bao-clb`), nhan: t.giu("veDs") }} />
  );
}
