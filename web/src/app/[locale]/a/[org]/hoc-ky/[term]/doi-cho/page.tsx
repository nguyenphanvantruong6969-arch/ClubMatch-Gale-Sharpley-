import { ngayGio } from "@/i18n/ngay_gio";
import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { choConLai, clbCuaBuoi, docDuLieuDoiTay, LY_DO_MAX, LY_DO_MIN, moDoiTay, timHocSinh } from "@/lib/phan_bo/doi_cho_tay";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { doiChoTayAction } from "./actions";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

const mot = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/**
 * NF1: nhà trường đổi chỗ một em bằng tay sau công bố (trường hợp đặc biệt, đơn báo sai đã chấp nhận). Tìm em, chọn buổi và
 * CLB mới (hoặc bỏ chỗ), ghi lý do. Lý do chỉ admin thấy; em nhận thông báo không kèm lý do.
 */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org, term } = await params;
  const locale = await getLocale();
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const tt = t.long;
  const coMa = (k: string) => t.has(k as never);
  const khong = <TrangCan tieuDe={t.giu("khongTimThay.title")} noiDung={t.giu("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t.giu(`${p.loi}.title`)} noiDung={t.giu(`${p.loi}.body`)} />;
  const [o, h] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !h.ok || !h.data || h.data.org_id !== o.data.id) return khong;
  const r = await docDuLieuDoiTay(p.rest, term);
  if (!r.ok || !r.data) return <TrangCan tieuDe={t.giu("doiTay.tieuDe")} noiDung={t.ghep((tt) => moTaLoi(tt as never, r.errors[0] ?? { code: "loi_chung", params: {} }, coMa))} />;
  const d = r.data;
  const sp = await searchParams;
  const flash = docFlash(sp);
  const q = mot(sp.q).slice(0, 80);
  const donChon = d.don.find((x) => x.id === mot(sp.don)) ?? null;
  const hsId = donChon?.membership_id ?? (UUID.test(mot(sp.hs)) ? mot(sp.hs) : "");
  const em = d.hoc_sinh.find((x) => x.membership_id === hsId) ?? null;
  const ketQua = timHocSinh(d.hoc_sinh, q);
  const mo = moDoiTay(d.term.phase);
  const tenClb = new Map(d.clb.map((c) => [c.id, c.name]));
  const tenBuoi = new Map(d.buoi.map((b) => [b.id, b.label]));
  const tenHs = new Map(d.hoc_sinh.map((x) => [x.membership_id, x.ten || x.ma]));
  const fmt = ngayGio(locale, { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const goc = hrefCong(locale, `/a/${org}/hoc-ky/${term}/doi-cho`);
  const an = (k: string, v: string) => <input type="hidden" name={k} value={v} />;
  const donCuaEm = em ? d.don.filter((x) => x.membership_id === em.membership_id) : [];
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>← {d.term.name}</LienKet>
      <div className="page-head">
        <h1>{t.giu("doiTay.tieuDe")}</h1>
        <p className="lede">{t.giu("doiTay.lede")}</p>
      </div>
      <FlashView flash={flash} t={tt} coMa={coMa} />
      {!mo && <ThongBao loai="info" tieuDe={t.giu("doiTay.ngoaiGiaiDoan")} />}

      <form method="get" action={goc} className="form-row" role="search">
        <div className="field" style={{ flex: "1 1 14rem", maxInlineSize: "28rem" }}>
          <label htmlFor="q" className="visually-hidden">{t.giu("doiTay.timNhan")}</label>
          <input id="q" name="q" type="search" style={{ inlineSize: "100%" }} defaultValue={q} maxLength={80} placeholder={t("doiTay.timGoiY")} />
        </div>
        <button className="btn btn-secondary" type="submit">{t.giu("doiTay.tim")}</button>
      </form>
      {q !== "" && (ketQua.length === 0 ? <p role="status">{t.doan((t) => <>{t("doiTay.khongThay")} <LienKet href={goc}>{t("doiTay.xoaTim")}</LienKet></>)}</p> : (
        <ul className="notice-list">
          {ketQua.map((x) => (
            <li key={x.membership_id} className="notice-item">
              <LienKet href={`${goc}?hs=${x.membership_id}`}><strong>{x.ten || x.ma}</strong></LienKet>
              <span className="muted">, {x.ma}{x.lop ? `, ${x.lop}` : ""}</span>
            </li>
          ))}
        </ul>
      ))}

      {em && (
        <section aria-labelledby="em-dang-chon">
          <h2 id="em-dang-chon">{em.ten || em.ma} <span className="muted">{em.ma}{em.lop ? `, ${em.lop}` : ""}</span></h2>
          <div className="hang-gap-ds">
          {d.buoi.filter((b) => b.id in em.cho).map((b) => {
            const hienTai = em.cho[b.id] ?? null;
            return (
              <details key={b.id} className="hang-gap" name="doi-cho" open={donChon?.day_id === b.id || undefined}>
              <summary><span>{b.label}</span><span className="hang-gap-tt">{t.ghep((t) => t("doiTay.choHienTai", { clb: hienTai ? (tenClb.get(hienTai) ?? "") : t("doiTay.chuaCoCho") }))}</span></summary>
              <form action={doiChoTayAction} className="form-grid hang-gap-than">
                {an("locale", locale)}{an("org", org)}{an("term", term)}{an("hs", em.membership_id)}{an("buoi", b.id)}
                <div className="field">
                  <label htmlFor={`clb-${b.id}`}>{t.giu("doiTay.clbMoi")}</label>
                  <select id={`clb-${b.id}`} name="clb" required defaultValue="">
                    <option value="" disabled>{t("doiTay.chonClb")}</option>
                    {clbCuaBuoi(d.clb, b.id).filter((c) => c.id !== hienTai).map((c) => {
                      const con = choConLai(c);
                      return (
                        <option key={c.id} value={c.id}>
                          {c.name}, {con === null ? t("doiTay.khongGioiHan") : con > 0 ? t("doiTay.conCho", { n: con }) : t("doiTay.hetCho")}
                        </option>
                      );
                    })}
                    {hienTai && <option value="bo">{t("doiTay.boCho")}</option>}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor={`ld-${b.id}`}>{t.giu("doiTay.lyDoNhan")}</label>
                  <textarea id={`ld-${b.id}`} name="ly_do" required minLength={LY_DO_MIN} maxLength={LY_DO_MAX} />
                  <span className="hint">{t.giu("doiTay.lyDoGoiY")}</span>
                </div>
                {donCuaEm.some((x) => x.day_id === null || x.day_id === b.id) && (
                  <div className="field">
                    <label htmlFor={`don-${b.id}`}>{t.giu("doiTay.ganDon")}</label>
                    <select id={`don-${b.id}`} name="don" defaultValue={donChon && (donChon.day_id === null || donChon.day_id === b.id) ? donChon.id : ""}>
                      <option value="">{t("doiTay.khongGanDon")}</option>
                      {donCuaEm.filter((x) => x.day_id === null || x.day_id === b.id).map((x) => (
                        <option key={x.id} value={x.id}>{tt(`khieuNai.loai.${x.loai}`)}, {fmt(x.created_at)}</option>
                      ))}
                    </select>
                  </div>
                )}
                <label><input type="checkbox" name="vuot" value="1" /> {t.giu("doiTay.vuotSucChua")}</label>
                <div className="row-actions">
                  <NutGui className="btn btn-primary" disabled={!mo}>{t.giu("doiTay.luu")}</NutGui>
                </div>
              </form>
              </details>
            );
          })}
          </div>
        </section>
      )}

      <h2>{t.giu("doiTay.daDoi")}</h2>
      {d.da_doi.length === 0 ? <p className="muted">{t.giu("doiTay.chuaDoi")}</p> : (
        <div className="table-wrap" tabIndex={0}>
          <table className="progress-table">
            <caption className="visually-hidden">{t.giu("doiTay.daDoi")}</caption>
            <thead>
              <tr>
                <th scope="col">{t.giu("doiTay.cot.luc")}</th>
                <th scope="col">{t.giu("doiTay.cot.hocSinh")}</th>
                <th scope="col">{t.giu("doiTay.cot.buoi")}</th>
                <th scope="col">{t.giu("doiTay.cot.clbMoi")}</th>
                <th scope="col">{t.giu("doiTay.cot.lyDo")}</th>
              </tr>
            </thead>
            <tbody>
              {d.da_doi.map((x) => (
                <tr key={x.id}>
                  <td>{fmt.giu(x.at)}</td>
                  <td>{tenHs.get(x.membership_id) ?? "—"}</td>
                  <td>{tenBuoi.get(x.day_id) ?? ""}</td>
                  <td>{t.ghep((t) => `${x.club_id ? (tenClb.get(x.club_id) ?? "") : t("doiTay.daBo")}${x.vuot_suc_chua ? `, ${t("doiTay.daVuot")}` : ""}`)}</td>
                  <td>{x.ly_do}{x.appeal_id ? <span className="muted">{t.ghep((t) => `, ${t("doiTay.coDon")}`)}</span> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
