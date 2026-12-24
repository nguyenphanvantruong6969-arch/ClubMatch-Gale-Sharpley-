import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getTranslations, setRequestLocale } from "next-intl/server";
import FlashView from "@/components/hoc_ky/Flash";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docLichHocKy, THU } from "@/lib/lich/ics";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { datLichAction } from "./actions";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

/**
 * D2: admin đặt khoảng ngày CLB sinh hoạt và mỗi buổi vào thứ mấy, mấy giờ. Học sinh và giáo viên tải lịch .ics từ trang của họ
 * sau khi công bố kết quả.
 */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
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
  const l = await docLichHocKy(p.rest, term);
  if (!l.ok || !l.data) return <TrangCan tieuDe={t("lich.tieuDe")} noiDung={moTaLoi(tt, l.errors[0], coMa)} />;
  const d = l.data;
  const flash = docFlash(await searchParams);
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>← {h.data.name}</LienKet>
      <div className="page-head">
        <h1>{t("lich.tieuDe")}</h1>
        <p className="lede">{t("lich.lede")}</p>
      </div>
      <FlashView flash={flash} t={tt} coMa={coMa} nhanGiaiDoan={(g) => tt(`giaiDoanTrongCau.${g}`)} />
      {d.buoi.length === 0 ? <p className="muted">{t("lich.chuaCoBuoi")}</p> : (
        <form action={datLichAction} className="section">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="org" value={org} />
          <input type="hidden" name="term" value={term} />
          <div className="form-grid">
            <div className="field">
              <label htmlFor="tu">{t("lich.tu")}</label>
              <input id="tu" name="tu" type="date" required defaultValue={d.tu ?? ""} />
            </div>
            <div className="field">
              <label htmlFor="den">{t("lich.den")}</label>
              <input id="den" name="den" type="date" required defaultValue={d.den ?? ""} />
            </div>
          </div>
          <div className="table-wrap">
            <table className="progress-table">
              <caption className="visually-hidden">{t("lich.bang")}</caption>
              <thead>
                <tr>
                  <th scope="col">{t("lich.cot.buoi")}</th><th scope="col">{t("lich.cot.thu")}</th>
                  <th scope="col">{t("lich.cot.batDau")}</th><th scope="col">{t("lich.cot.ketThuc")}</th>
                </tr>
              </thead>
              <tbody>
                {d.buoi.map((b) => (
                  <tr key={b.day_id}>
                    <th scope="row">{b.label}<input type="hidden" name="day" value={b.day_id} /></th>
                    <td>
                      <label className="visually-hidden" htmlFor={`thu_${b.day_id}`}>{t("lich.cot.thu")}, {b.label}</label>
                      <select id={`thu_${b.day_id}`} name={`thu_${b.day_id}`} defaultValue={b.thu ? String(b.thu) : ""}>
                        <option value="">{t("lich.khongLich")}</option>
                        {THU.map((n) => <option key={n} value={n}>{t(`lich.thu.${n}` as never)}</option>)}
                      </select>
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
          <p className="hint">{t("lich.goiY")}</p>
          <div className="row-actions"><NutGui className="btn btn-primary">{t("lich.luu")}</NutGui></div>
        </form>
      )}
    </div>
  );
}
