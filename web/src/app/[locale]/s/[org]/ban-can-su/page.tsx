import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import { diemDanhHoAction, duyetNhapAction, guiNhapAction } from "@/app/[locale]/cong-cu-clb/actions";
import { ThongBaoForm } from "@/components/cong_cu_clb/chung";
import HangGap from "@/components/cong_cu_clb/HangGap";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { docTrangBan, docViecBan, ngayHien, ngayThu } from "@/lib/phan_bo/cong_cu_clb";
import { NGAY_ISO, TRANG_THAI_DD } from "@/lib/phan_bo/diem_danh";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";
import { NOI_DUNG_MAX, TIEU_DE_MAX } from "@/lib/thong_bao_clb/du_lieu";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/s/[org]");
}

/** QL4: trưởng / phó CLB điểm danh hộ (hôm nay và 7 ngày trước) và soạn nháp thông báo cho giáo viên duyệt. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org } = await params;
  const locale = await getLocale();
  await requirePortal(locale as Locale, "/s/[org]", org);
  const t = await getTranslations({ locale, namespace: "hocKy.ban" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const d = await getTranslations({ locale, namespace: "diemDanh" });
  const khong = <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  if (!SLUG.test(org)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return khong;
  const sp = await searchParams;
  const viec = await docViecBan(p.rest, o.data.id);
  const ds = viec.ok ? viec.data ?? [] : [];
  const chon = ds.find((v) => v.club_id === sp.clb) ?? ds[0];
  const ngayHoi = typeof sp.ngay === "string" && NGAY_ISO.test(sp.ngay) ? sp.ngay : null;
  const r = chon && UUID.test(chon.club_id) ? await docTrangBan(p.rest, chon.club_id, ngayHoi) : null;
  const x = r?.ok ? r.data : null;
  const an = (k: string, v: string) => <input type="hidden" name={k} value={v} />;
  const chung = x ? <>{an("locale", locale)}{an("org", org)}{an("club", x.clb.id)}{an("ngay", x.ngay)}{an("trang", "ban")}</> : null;
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/s/${org}`)}>← {t.giu("veCong")}</LienKet>
      <div className="page-head">
        <h1>{x ? x.clb.name : t.giu("trangTieuDe")}</h1>
      </div>
      <ThongBaoForm locale={locale} flash={docFlash(sp)} />
      {ds.length > 1 && (
        <nav className="row-actions" aria-label={t("chonClb")}>
          {ds.map((v) => (
            <LienKet key={v.club_id} className="cham" aria-current={v.club_id === chon?.club_id ? "page" : undefined}
              href={`${hrefCong(locale, `/s/${org}/ban-can-su`)}?clb=${v.club_id}`}>{v.club_name}</LienKet>
          ))}
        </nav>
      )}
      {!x ? <p>{t.giu("khongConVaiTro")}</p> : (
        <>
          <div className="hai-cot">
          <div className="cot-chinh">
          <section className="section" aria-labelledby="ghi">
            <div className="dau-buoi">
              <h2 id="ghi">{t.ghep((_, l) => ngayThu(x.ngay, l))}</h2>
              <details className="gy-mo">
                <summary>{d.giu("doiNgay")}</summary>
                <form method="get" className="form-row">
                  <input type="hidden" name="clb" value={x.clb.id} />
                  <label htmlFor="ban-ngay">{d.giu("ngay")}</label>
                  <input id="ban-ngay" type="date" name="ngay" defaultValue={x.ngay} max={x.hom_nay} />
                  <button className="link-btn" type="submit">{d.giu("chonNgay")}</button>
                </form>
              </details>
            </div>
            {x.gv_da_ghi ? <p>{t.ghep((t, l) => t("gvDaGhi", { ngay: ngayHien(x.ngay, l) }))}</p> : (
              <form action={diemDanhHoAction} key={x.ngay}>
                {chung}
                {x.hoc_sinh.some((hs) => hs.trang_thai) ? <p className="muted">✓ {d.giu("daCoBuoi")}</p> : <p><strong>{d.giu("chuaLuu")}</strong></p>}
                <div className="table-wrap bang-du bang-dd" tabIndex={0}>
                  <table className="progress-table">
                    <caption className="visually-hidden">{t.giu("diemDanhHo")}</caption>
                    <thead>
                      <tr>
                        <th scope="col">{d.giu("cot.ten")}</th>
                        {TRANG_THAI_DD.map((s) => <th key={s} scope="col">{d.giu(`cotTrangThai.${s}`)}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {x.hoc_sinh.map((hs) => (
                        <tr key={hs.membership_id}>
                          <th scope="row">{hs.ten || t.giu("khongTen")}<span className="ten-phu">{hs.lop}</span></th>
                          {TRANG_THAI_DD.map((s) => (
                            <td key={s}>
                              <label className="o-chon">
                                <input type="radio" name={`tt_${hs.membership_id}`} value={s} defaultChecked={(hs.trang_thai ?? "co_mat") === s}
                                  aria-label={`${hs.ten || t("khongTen")}: ${d(`trangThai.${s}`)}`} />
                              </label>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="row-actions"><NutGui className="btn btn-primary">{d.giu("luu")}</NutGui></div>
              </form>
            )}
          </section>
          </div>
          <div className="cot-phu">
          <div className="hang-gap-ds">
          <HangGap nhom="ban" ten={t.giu("nhapTieuDe")} tinhTrang={x.nhap.length > 0 ? t.giu("soChoDuyet", { n: x.nhap.length }) : undefined}>
            <p className="muted">{t.giu("nhapMoTa")}</p>
            <form action={guiNhapAction} className="form-grid">
              {chung}
              <div className="field">
                <label htmlFor="tieu_de">{t.giu("tieuDeNhan")}</label>
                <input id="tieu_de" name="tieu_de" type="text" placeholder={t("tieuDeViDu")} required maxLength={TIEU_DE_MAX} />
              </div>
              <div className="field">
                <label htmlFor="noi_dung">{t.giu("noiDungNhan")}</label>
                <textarea id="noi_dung" name="noi_dung" required maxLength={NOI_DUNG_MAX} rows={4} />
              </div>
              <div className="row-actions"><NutGui className="btn btn-secondary">{t.giu("guiNhap")}</NutGui></div>
            </form>
            {x.nhap.length > 0 && (
              <ul className="notice-list">
                {x.nhap.map((n) => (
                  <li key={n.id} className="notice-item">
                    <p className="notice-text"><strong>{n.tieu_de}</strong></p>
                    <p className="giu-dong">{n.noi_dung}</p>
                    <p className="muted">{t.giu("choDuyet")}</p>
                    <form action={duyetNhapAction} className="notice-actions">
                      {chung}{an("nhap", n.id)}{an("gui", "0")}
                      <NutGui className="link-btn">{t.giu("rut")}</NutGui>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </HangGap>
          </div>
          </div>
          </div>
        </>
      )}
    </div>
  );
}
