import { getTranslations, setRequestLocale } from "next-intl/server";
import TrangCan from "@/components/hoc_ky/TrangCan";
import QuanLyThongBaoClb from "@/components/thong_bao_clb/QuanLyThongBaoClb";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docNhapThongBao } from "@/lib/phan_bo/cong_cu_clb";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { docQuanLy } from "@/lib/thong_bao_clb/du_lieu";

export const dynamic = "force-dynamic";

/** NF2: giáo viên gửi thông báo một chiều cho mọi em đang giữ chỗ ở CLB mình phụ trách. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string; club: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org, club } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "thongBaoClb" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  const khong = <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(club)) return khong;
  await requirePortal(locale as Locale, "/t/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const [o, r] = await Promise.all([docOrg(p.rest, org), docQuanLy(p.rest, club)]);
  if (!o.ok || !o.data) return khong;
  if (!r.ok || !r.data) return <TrangCan tieuDe={t("tieuDe")} noiDung={moTaLoi(hh, r.errors[0] ?? { code: "loi_chung", params: {} }, (k) => h.has(k as never))} />;
  if (r.data.org_id !== o.data.id) return khong;
  const nhap = await docNhapThongBao(p.rest, club);
  return (
    <QuanLyThongBaoClb nhap={nhap.ok ? nhap.data ?? [] : []} locale={locale} org={org} tenTruong={o.data.name} d={r.data} flash={docFlash(await searchParams)}
      ve={{ href: hrefCong(locale, `/t/${org}/thong-bao-clb`), nhan: t("veDs") }} />
  );
}
