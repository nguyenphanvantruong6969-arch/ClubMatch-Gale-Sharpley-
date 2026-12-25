import LienKet from "@/components/LienKet";
import { getTranslations, setRequestLocale } from "next-intl/server";
import HangClb from "@/components/ho_so/HangClb";
import HangGap from "@/components/cong_cu_clb/HangGap";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import EmptyState from "@/components/ui/EmptyState";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docTinhHinh, ngayHien, phanTram, soLieuLyDo, type ClbTinhHinh } from "@/lib/phan_bo/tinh_hinh";
import { hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

/** QL1: tỉ lệ có mặt, xu hướng và CLB lâu chưa điểm danh. Chỉ đọc; không xếp hạng CLB. */
export default async function Page({ params }: { params: Promise<{ locale: string; org: string; term: string }> }) {
  const { locale, org, term } = await params;
  setRequestLocale(locale);
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  const coMa = (k: string) => t.has(k as never);
  const khong = <TrangCan tieuDe={t("khongTimThay.title")} noiDung={t("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t(`${p.loi}.title`)} noiDung={t(`${p.loi}.body`)} />;
  const [o, h] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !h.ok || !h.data || h.data.org_id !== o.data.id) return khong;
  const r = await docTinhHinh(p.rest, term);
  const goc = hrefCong(locale, `/a/${org}/hoc-ky/${term}`);
  const dau = (
    <>
      <LienKet className="crumb" href={`${goc}/phan-bo`}>← {h.data.name}</LienKet>
      <div className="page-head">
        <h1>{t("tinhHinh.tieuDe")}</h1>
      </div>
    </>
  );
  if (!r.ok || !r.data) {
    const loi = r.errors[0];
    return (
      <div className="wrap page portal">
        {dau}
        <ThongBao loai="info" tieuDe={loi?.code === "sai_giai_doan_cho" ? t("tinhHinh.chuaCongBo") : moTaLoi(tt, loi, coMa)} />
      </div>
    );
  }
  const clb = r.data.clb;
  const canXem = clb.filter((c) => c.co.length > 0);
  const conLai = clb.filter((c) => c.co.length === 0);
  const hang = (c: ClbTinhHinh) => (
    <HangClb key={c.id} ten={c.name} href={`${goc}/ho-so-clb/${c.id}`} tiLe={phanTram(c.ti_le)} nhanTiLe={t("tinhHinh.coMat")} trong={t("tinhHinh.chuaDiemDanh")}
      phu={[c.buoi, t("tinhHinh.hocSinh", { n: c.so_em }), c.so_buoi > 0 ? t("tinhHinh.soBuoi", { n: c.so_buoi }) : null,
        c.buoi_cuoi ? t("tinhHinh.buoiCuoi", { ngay: ngayHien(c.buoi_cuoi, locale) }) : null]}>
      {c.co.length > 0 && (
        <>
          <ul className="hang-ly-do">{c.co.map((x) => <li key={x}>{t(`tinhHinh.lyDo.${x}`, soLieuLyDo(c))}</li>)}</ul>
          <LienKet className="cham" href={`${goc}/diem-danh/${c.id}`} aria-label={`${t("tinhHinh.xemDiemDanh")} ${c.name}`}>{t("tinhHinh.xemDiemDanh")}</LienKet>
        </>
      )}
    </HangClb>
  );
  return (
    <div className="wrap page portal">
      {dau}
      {clb.length === 0 ? <EmptyState tieuDe={t("tinhHinh.khongCoClb")} /> : (
        <>
          <section className="section" aria-labelledby="th-can-xem">
            <h2 id="th-can-xem">{canXem.length > 0 ? t("tinhHinh.canXem", { n: canXem.length }) : t("tinhHinh.khongCanXem")}</h2>
            {canXem.length > 0 && <ul className="hang-ds">{canXem.map(hang)}</ul>}
            <details className="gy-mo">
              <summary>{t("tinhHinh.cachTinh")}</summary>
              <ul className="gy-cach">{(["lau", "giam", "vang", "luuY"] as const).map((k) => <li key={k}>{t(`tinhHinh.cach.${k}`)}</li>)}</ul>
            </details>
          </section>
          {conLai.length > 0 && (
            <div className="hang-gap-ds" style={{ maxInlineSize: "none" }}>
              <HangGap nhom="th" ten={t("tinhHinh.conLai", { n: conLai.length })}>
                <ul className="hang-ds">{conLai.map(hang)}</ul>
              </HangGap>
            </div>
          )}
        </>
      )}
    </div>
  );
}
