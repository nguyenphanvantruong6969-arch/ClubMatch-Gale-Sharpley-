import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import FlashView from "@/components/hoc_ky/Flash";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docLichHocKy, THU } from "@/lib/lich/ics";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { datLichAction } from "./actions";
import NgayNghiChung from "@/components/hoc_ky/NgayNghiChung";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

/**
 * D2: admin đặt khoảng ngày CLB sinh hoạt và mỗi buổi vào thứ mấy, mấy giờ. Học sinh và giáo viên tải lịch .ics từ trang của họ
 * sau khi công bố kết quả.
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
  const l = await docLichHocKy(p.rest, term);
  if (!l.ok || !l.data) return <TrangCan tieuDe={t.giu("lich.tieuDe")} noiDung={t.ghep((tt) => moTaLoi(tt as never, l.errors[0], coMa))} />;
  const d = l.data;
  const sp = await searchParams;
  const flash = docFlash(sp);
  // NC1: thao tác từ mục ngày nghỉ thì lời đáp hiện trong mục đó; mục đang ẩn thì vẫn hiện ở đầu trang.
  const trongMuc = sp.muc === "nghi" && !!d.ngay_nghi;
  const moi = typeof sp.moi === "string" && UUID.test(sp.moi) ? sp.moi : "";
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>← {h.data.name}</LienKet>
      <div className="page-head">
        <h1>{t.giu("lich.tieuDe")}</h1>
        <p className="lede">{t.giu("lich.lede")}</p>
      </div>
      <FlashView flash={trongMuc ? null : flash} t={tt} coMa={coMa} />
      {d.buoi.length === 0 ? <p className="muted">{t.giu("lich.chuaCoBuoi")}</p> : (
        <form action={datLichAction} className="section">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="org" value={org} />
          <input type="hidden" name="term" value={term} />
          <div className="form-grid">
            <div className="o-ngan">
              <div className="field">
                <label htmlFor="tu">{t.giu("lich.tu")}</label>
                <input id="tu" name="tu" type="date" required defaultValue={d.tu ?? ""} />
              </div>
              <div className="field">
                <label htmlFor="den">{t.giu("lich.den")}</label>
                <input id="den" name="den" type="date" required defaultValue={d.den ?? ""} />
              </div>
            </div>
          </div>
          <div className="table-wrap" tabIndex={0}>
            <table className="progress-table">
              <caption className="visually-hidden">{t.giu("lich.bang")}</caption>
              <thead>
                <tr>
                  <th scope="col">{t.giu("lich.cot.buoi")}</th><th scope="col">{t.giu("lich.cot.thu")}</th>
                  <th scope="col">{t.giu("lich.cot.batDau")}</th><th scope="col">{t.giu("lich.cot.ketThuc")}</th>
                </tr>
              </thead>
              <tbody>
                {d.buoi.map((b) => (
                  <tr key={b.day_id}>
                    <th scope="row">{b.label}<input type="hidden" name="day" value={b.day_id} /></th>
                    <td>
                      <label className="visually-hidden" htmlFor={`thu_${b.day_id}`}>{t("lich.cot.thu")}, {b.label}</label>
                      <span className="chon-giu">
                        {t.chon((t) => [t("lich.khongLich"), ...THU.map((n) => t(`lich.thu.${n}` as never))])}
                        <select id={`thu_${b.day_id}`} name={`thu_${b.day_id}`} defaultValue={b.thu ? String(b.thu) : ""}>
                          <option value="">{t("lich.khongLich")}</option>
                          {THU.map((n) => <option key={n} value={n}>{t(`lich.thu.${n}` as never)}</option>)}
                        </select>
                      </span>
                    </td>
                    <td>
                      <label className="visually-hidden" htmlFor={`bd_${b.day_id}`}>{t("lich.cot.batDau")}, {b.label}</label>
                      <input id={`bd_${b.day_id}`} name={`bd_${b.day_id}`} type="time" defaultValue={b.bat_dau ?? ""} />
                    </td>
                    <td>
                      <label className="visually-hidden" htmlFor={`kt_${b.day_id}`}>{t("lich.cot.ketThuc")}, {b.label}</label>
                      <input id={`kt_${b.day_id}`} name={`kt_${b.day_id}`} type="time" defaultValue={b.ket_thuc ?? ""} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint">{t.giu("lich.goiY")}</p>
          <div className="row-actions"><NutGui className="btn btn-primary">{t.giu("lich.luu")}</NutGui></div>
        </form>
      )}
      {d.ngay_nghi && d.hom_nay && d.giai_doan && (
        <NgayNghiChung locale={locale} d={{ tu: d.tu, den: d.den, hom_nay: d.hom_nay, giai_doan: d.giai_doan, ngay_nghi: d.ngay_nghi }}
          moi={moi} bao={trongMuc ? <FlashView flash={flash} t={tt} coMa={coMa} /> : null} an={<><input type="hidden" name="locale" value={locale} /><input type="hidden" name="org" value={org} /><input type="hidden" name="term" value={term} /></>} />
      )}
    </div>
  );
}
