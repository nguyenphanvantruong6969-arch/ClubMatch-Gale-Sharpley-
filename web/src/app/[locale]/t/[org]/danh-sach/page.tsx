import LienKet from "@/components/LienKet";
import { getTranslations, setRequestLocale } from "next-intl/server";
import DanhSachXepView from "@/components/danh_sach/DanhSachXepView";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docDanhSachHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { GIAI_DOAN } from "@/lib/hoc_ky/giai_doan";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docDanhSach, docLoc, type KieuDanhSach } from "@/lib/phan_bo/danh_sach";
import { hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

/** C5: giáo viên CLB in danh sách CLB mình phụ trách; giáo viên chủ nhiệm in danh sách CLB của lớp mình (từ khi công bố). */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "danhSach" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const lk = await getTranslations({ locale, namespace: "bs3.lienKet" });
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  const khong = <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  if (!SLUG.test(org)) return khong;
  await requirePortal(locale as Locale, "/t/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return khong;
  const sp = await searchParams;
  const ds = await docDanhSachHocKy(p.rest, o.data.id);
  const congBo = (ds.data ?? []).filter((x) => GIAI_DOAN.indexOf(x.phase) >= GIAI_DOAN.indexOf("PUBLISHED"));
  const chon = typeof sp.hk === "string" && UUID.test(sp.hk) ? congBo.find((x) => x.id === sp.hk) : undefined;
  const hk = chon ?? congBo.find((x) => x.phase !== "ARCHIVED") ?? congBo[0];
  const kieu: KieuDanhSach = sp.kieu === "lop" ? "lop" : "clb";
  const goc = hrefCong(locale, `/t/${org}/danh-sach`);
  const r = hk ? await docDanhSach(p.rest, hk.id) : null;
  const dau = (
    <>
      <p className="gv-lk"><LienKet className="cham" href={hrefCong(locale, `/t/${org}/diem-danh`)}>{t("moDiemDanh")}</LienKet><LienKet className="cham" href={hrefCong(locale, `/t/${org}/phieu`)}>{lk("phieu")}</LienKet></p>
      {congBo.length > 1 && (
        <form method="get" className="form-row">
          <div className="field">
            <label htmlFor="hk">{t("hocKy")}</label>
            <select id="hk" name="hk" defaultValue={hk?.id}>{congBo.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
          </div>
          <input type="hidden" name="kieu" value={kieu} />
          <button className="link-btn" type="submit">{t("xem")}</button>
        </form>
      )}
    </>
  );
  return (
    <div className="wrap page portal">
      <LienKet className="crumb no-print" href={hrefCong(locale, `/t/${org}`)}>← {t("veCong")}</LienKet>
      <div className="page-head">
        <p className="chi-in">{o.data.name}{hk ? `, ${hk.name}` : ""}</p>
        <h1>{t("tieuDe")}</h1>
        <p className="lede no-print">{t("ledeGiaoVien")}</p>
      </div>
      {(!hk || !r || !r.ok || !r.data) && <div className="ds-thanh no-print">{dau}</div>}
      {!hk || !r ? <ThongBao loai="info" tieuDe={t("chuaCongBo")} />
        : !r.ok || !r.data ? <ThongBao loai="info" tieuDe={moTaLoi(hh, r.errors[0], (k) => h.has(k as never))} />
          : <DanhSachXepView locale={locale} d={r.data} kieu={kieu}
              goc={goc} giu={{ hk: hk.id }} loc={docLoc(sp)} dau={dau} />}
    </div>
  );
}
