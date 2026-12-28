import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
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
export default async function Page({ params }: { params: Promise<{ org: string; term: string }> }) {
  const { org, term } = await params;
  const locale = await getLocale();
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const coMa = (k: string) => t.has(k as never);
  const khong = <TrangCan tieuDe={t.giu("khongTimThay.title")} noiDung={t.giu("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t.giu(`${p.loi}.title`)} noiDung={t.giu(`${p.loi}.body`)} />;
  const [o, h] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !h.ok || !h.data || h.data.org_id !== o.data.id) return khong;
  const r = await docTinhHinh(p.rest, term);
  const goc = hrefCong(locale, `/a/${org}/hoc-ky/${term}`);
  const dau = (
    <>
      <LienKet className="crumb" href={`${goc}/phan-bo`}>← {h.data.name}</LienKet>
      <div className="page-head">
        <h1>{t.giu("tinhHinh.tieuDe")}</h1>
      </div>
    </>
  );
  if (!r.ok || !r.data) {
    const loi = r.errors[0];
    return (
      <div className="wrap page portal">
        {dau}
        <ThongBao loai="info" tieuDe={loi?.code === "sai_giai_doan_cho" ? t.giu("tinhHinh.chuaCongBo") : t.ghep((tt) => moTaLoi(tt as never, loi, coMa))} />
      </div>
    );
  }
  const clb = r.data.clb;
  const canXem = clb.filter((c) => c.co.length > 0);
  const conLai = clb.filter((c) => c.co.length === 0);
  const hang = (c: ClbTinhHinh) => (
    <HangClb key={c.id} ten={c.name} href={`${goc}/ho-so-clb/${c.id}`} tiLe={phanTram(c.ti_le)} nhanTiLe={t.giu("tinhHinh.coMat")} trong={t.giu("tinhHinh.chuaDiemDanh")}
      phu={[{ nhan: t.giu("tinhHinh.buoi"), gia: c.buoi }, { nhan: t.giu("tinhHinh.hocSinh"), gia: c.so_em }, { nhan: t.giu("tinhHinh.soBuoi"), gia: t.giu("tinhHinh.nBuoi", { n: c.so_buoi }) },
        c.buoi_cuoi ? { nhan: t.giu("tinhHinh.buoiCuoi"), gia: t.ghep((_, l) => ngayHien(c.buoi_cuoi!, l)) } : null]}>
      {c.co.length > 0 && (
        <>
          <ul className="hang-ly-do">{c.co.map((x) => <li key={x}>{t.giu(`tinhHinh.lyDo.${x}`, soLieuLyDo(c))}</li>)}</ul>
          <LienKet className="cham" href={`${goc}/diem-danh/${c.id}`} aria-label={`${t("tinhHinh.xemDiemDanh")} ${c.name}`}>{t.giu("tinhHinh.xemDiemDanh")}</LienKet>
        </>
      )}
    </HangClb>
  );
  return (
    <div className="wrap page portal">
      {dau}
      {clb.length === 0 ? <EmptyState tieuDe={t.giu("tinhHinh.khongCoClb")} moTa={t.giu("tinhHinh.khongCoClbMoTa")} /> : (
        <>
          <section className="section" aria-labelledby="th-can-xem">
            <h2 id="th-can-xem">{canXem.length > 0 ? t.giu("tinhHinh.canXem", { n: canXem.length }) : t.giu("tinhHinh.khongCanXem")}</h2>
            {canXem.length > 0 && <ul className="hang-ds">{canXem.map(hang)}</ul>}
            <details className="gy-mo">
              <summary>{t.giu("tinhHinh.cachTinh")}</summary>
              <ul className="gy-cach">{(["lau", "giam", "vang", "luuY"] as const).map((k) => <li key={k}>{t.giu(`tinhHinh.cach.${k}`)}</li>)}</ul>
            </details>
          </section>
          {conLai.length > 0 && (
            <div className="hang-gap-ds" style={{ maxInlineSize: "none" }}>
              <HangGap nhom="th" ten={t.giu("tinhHinh.conLai", { n: conLai.length })}>
                <ul className="hang-ds">{conLai.map(hang)}</ul>
              </HangGap>
            </div>
          )}
        </>
      )}
    </div>
  );
}
