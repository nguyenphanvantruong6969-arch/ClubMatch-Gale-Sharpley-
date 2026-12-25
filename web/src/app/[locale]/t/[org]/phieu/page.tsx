import LienKet from "@/components/LienKet";
import { getTranslations, setRequestLocale } from "next-intl/server";
import PhieuView from "@/components/bien_ban/PhieuView";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docDanhSachHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { GIAI_DOAN } from "@/lib/hoc_ky/giai_doan";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docPhieu } from "@/lib/phan_bo/bien_ban";
import { hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

/** BS3: giáo viên CLB in phiếu giải trình (chỉ dòng CLB mình); chủ nhiệm in phiếu của lớp mình. Từ khi công bố. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "bs3.phieu" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  if (!SLUG.test(org)) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  await requirePortal(locale as Locale, "/t/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const sp = await searchParams;
  const ds = await docDanhSachHocKy(p.rest, o.data.id);
  const congBo = (ds.data ?? []).filter((x) => GIAI_DOAN.indexOf(x.phase) >= GIAI_DOAN.indexOf("PUBLISHED"));
  const hk = (typeof sp.hk === "string" && UUID.test(sp.hk) ? congBo.find((x) => x.id === sp.hk) : undefined) ?? congBo.find((x) => x.phase !== "ARCHIVED") ?? congBo[0];
  const r = hk ? await docPhieu(p.rest, hk.id, null) : null;
  return (
    <div className="wrap page portal">
      <LienKet className="crumb no-print" href={hrefCong(locale, `/t/${org}`)}>← {t("veCong")}</LienKet>
      <div className="page-head">
        <p className="chi-in">{o.data.name}{hk ? `, ${hk.name}` : ""}</p>
        <h1>{t("tieuDe")}</h1>
        <p className="lede no-print">{t("ledeGiaoVien")}</p>
      </div>
      {congBo.length > 1 && (
        <form method="get" className="form-row no-print">
          <label htmlFor="hk">{t("hocKy")}</label>
          <select id="hk" name="hk" defaultValue={hk?.id}>{congBo.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
          <button className="link-btn" type="submit">{t("xem")}</button>
        </form>
      )}
      {!hk || !r ? <ThongBao loai="info" tieuDe={t("chuaCongBo")} />
        : !r.ok || !r.data ? <ThongBao loai="info" tieuDe={moTaLoi(hh, r.errors[0], (k) => h.has(k as never))} />
          : <PhieuView locale={locale} d={r.data} />}
    </div>
  );
}
