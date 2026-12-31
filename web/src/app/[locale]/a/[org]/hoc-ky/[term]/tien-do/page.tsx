import { soSanhLop } from "@/lib/ten_lop";
import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TienDoLive from "@/components/hoc_ky/TienDoLive";
import TrangCan from "@/components/hoc_ky/TrangCan";
import PortalTabs from "@/components/PortalTabs";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docLucNhac, docOrg, docTienDo } from "@/lib/hoc_ky/du_lieu";
import { GIAI_DOAN } from "@/lib/hoc_ky/giai_doan";
import { nhacLaiSau } from "@/lib/hoc_ky/nhac_lai";
import { bayGio } from "@/lib/lam_bai/du_lieu";
import { ngayGio } from "@/i18n/ngay_gio";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { tabQuanTri } from "@/lib/portal/tab_cong";
import { tiLe } from "@/lib/ti_le";
import { nhacDangKyAction } from "../../actions";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

/** Tiến độ đăng ký theo lớp: đã nộp / nháp / chưa bắt đầu. Chỉ số đếm, không có nguyện vọng của ai. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org, term } = await params;
  const locale = await getLocale();
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const tt = t.long;
  const coMa = (k: string) => t.has(k as never);
  const tc = await getTranslations({ locale, namespace: "congTab" });
  const khong = <TrangCan tieuDe={t.giu("khongTimThay.title")} noiDung={t.giu("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t.giu(`${p.loi}.title`)} noiDung={t.giu(`${p.loi}.body`)} />;
  const [o, h] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !h.ok || !h.data || h.data.org_id !== o.data.id) return khong;
  const tien = await docTienDo(p.rest, term);
  if (!tien.ok || !tien.data) return <TrangCan tieuDe={t.giu("chung.loi")} noiDung={t.ghep((tt) => moTaLoi(tt as never, tien.errors[0], coMa))} />;
  const lop = [...tien.data.lop].sort((a, b) => soSanhLop(a.lop, b.lop));
  const tong = lop.reduce((a, l) => ({ nop: a.nop + l.da_nop, tong: a.tong + l.tong }), { nop: 0, tong: 0 });
  const flash = docFlash(await searchParams);
  const dangMo = h.data.phase === "OPEN";
  const duCa = tong.tong > 0 && tong.nop === tong.tong;
  const daQuaMo = GIAI_DOAN.indexOf(h.data.phase) >= GIAI_DOAN.indexOf("OPEN");
  const lai = dangMo ? nhacLaiSau(await docLucNhac(p.rest, term), bayGio()) : null;
  const gio = ngayGio(locale, { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky`)}>← {t.giu("chung.quayLai")}</LienKet>
      <PortalTabs rong nhanVung={tc("label")} muc={tabQuanTri(locale, org, term, "tienDo", (k) => tc.giu(k))} />
      <div className="page-head td-dau">
        <div>
          <h1>{t.giu("tienDo.tieuDe")}</h1>
          <p className="figure-line so-chinh" role="status">{t.giu("tienDo.tong", { nop: tong.nop, tong: tong.tong })}</p>
        </div>
        {dangMo && tong.tong > 0 && !duCa && (
          <form action={nhacDangKyAction} className="td-nhac">
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="org" value={org} />
            <input type="hidden" name="term" value={term} />
            <NutGui className="btn btn-primary" disabled={!!lai}>{t.giu(lai ? "tienDo.daNhac" : "tienDo.nhacNut")}</NutGui>
            {lai && <p className="td-lai">{t.ghep((t, l) => t("tienDo.nhacLai", { luc: gio(lai, l) }))}</p>}
          </form>
        )}
        <span className="seat-bar nop-tong" aria-hidden="true"><span className="seat-fill" style={{ width: `${tiLe(tong.nop, tong.tong).rong}%` }} /></span>
      </div>
      {dangMo && <TienDoLive termId={term} />}
      {dangMo && duCa && <ThongBao loai="ok" tieuDe={t.giu("tienDo.duCa")} />}
      <FlashView flash={flash} t={tt} coMa={coMa} />
      {!daQuaMo && <ThongBao loai="info" tieuDe={t.giu("tienDo.chuaMo")} />}
      {lop.length === 0 ? (
        <p className="muted">{t.giu("tienDo.chuaCoLop")} <LienKet className="link-btn" href={hrefCong(locale, `/a/${org}/thanh-vien`)}>{t.giu("tienDo.moThanhVien")}</LienKet></p>
      ) : (
        <div className="table-wrap bang-du bang-gon bang-tien-do" tabIndex={0}>
          <table className="progress-table">
            <caption className="visually-hidden">{t.giu("tienDo.tieuDe")}</caption>
            <thead>
              <tr><th scope="col">{t.giu("tienDo.lop")}</th><th scope="col" className="cot-so an-hep">{t.giu("tienDo.daNop")}</th><th scope="col" className="cot-so an-hep">{t.giu("tienDo.nhap")}</th><th scope="col" className="cot-so an-hep">{t.giu("tienDo.chua")}</th><th scope="col" className="cot-so">{t.giu("tienDo.tiLe")}</th></tr>
            </thead>
            <tbody>
              {lop.map((l) => (
                <tr key={l.lop}>
                  <th scope="row">{l.lop || t.giu("tienDo.khongLop")}<span className="ten-phu chi-hep">{t.ghep((t) => t("tienDo.phu", { nop: l.da_nop, nhap: l.nhap, chua: l.chua_bat_dau }))}</span></th>
                  <td className="cot-so an-hep">{l.da_nop}</td><td className="cot-so an-hep">{l.nhap}</td><td className="cot-so an-hep">{l.chua_bat_dau}</td>
                  <td className="cot-so">
                    <span className="seat-bar" aria-hidden="true"><span className="seat-fill" style={{ width: `${tiLe(l.da_nop, l.tong).rong}%` }} /></span>
                    <span>{tiLe(l.da_nop, l.tong).chu}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
