import { getTranslations, setRequestLocale } from "next-intl/server";
import { ThongBaoForm } from "@/components/cong_cu_clb/chung";
import DsSuKien from "@/components/cong_cu_clb/DsSuKien";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docDanhSachHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { docQuanLySuKien } from "@/lib/phan_bo/cong_cu_clb";
import { moChoGiaiDoan } from "@/lib/phan_bo/danh_sach_cho";
import { docFlash, hrefCong, SLUG } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

/** QL6: giáo viên xem và đề xuất sự kiện của CLB mình (học kỳ đã công bố, chưa lưu trữ). */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "hocKy.suKien" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const khong = <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  if (!SLUG.test(org)) return khong;
  await requirePortal(locale as Locale, "/t/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return khong;
  const ds = await docDanhSachHocKy(p.rest, o.data.id);
  const hk = (ds.data ?? []).find((x) => moChoGiaiDoan(x.phase));
  const r = hk ? await docQuanLySuKien(p.rest, hk.id) : null;
  return (
    <div className="wrap page portal">
      <a className="crumb" href={hrefCong(locale, `/t/${org}/diem-danh`)}>← {t("veDiemDanh")}</a>
      <div className="page-head">
        <p className="eyebrow">{hk ? `${o.data.name}, ${hk.name}` : o.data.name}</p>
        <h1>{t("tieuDe")}</h1>
      </div>
      <ThongBaoForm locale={locale} flash={docFlash(await searchParams)} />
      {!r?.ok || !r.data ? <ThongBao loai="info" tieuDe={t("chuaMo")} />
        : <DsSuKien locale={locale} org={org} ve="t" d={r.data} href={(id) => hrefCong(locale, `/t/${org}/su-kien/${id}`)} />}
    </div>
  );
}
