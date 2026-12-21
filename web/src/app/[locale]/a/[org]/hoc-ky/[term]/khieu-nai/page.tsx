import { getTranslations, setRequestLocale } from "next-intl/server";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { cuaSo, docKhieuNaiAdmin, ND_MAX } from "@/lib/phan_bo/khieu_nai";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { xuLyKhieuNaiAction } from "./actions";

export const dynamic = "force-dynamic";

const CHIP: Record<string, string> = { cho: "chip chip-selective", dang_xem: "chip", chap_nhan: "chip chip-ok", tu_choi: "chip" };

/** C4: mọi khiếu nại về dữ liệu của học kỳ ở một chỗ; đơn chưa xong lên trước. Trả lời để báo cho học sinh. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org, term } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  const coMa = (k: string) => t.has(k as never);
  const khong = <TrangCan tieuDe={t("khongTimThay.title")} noiDung={t("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t(`${p.loi}.title`)} noiDung={t(`${p.loi}.body`)} />;
  const [o, h] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !h.ok || !h.data || h.data.org_id !== o.data.id) return khong;
  const [ds, moc] = await Promise.all([
    docKhieuNaiAdmin(p.rest, term),
    p.rest.select<{ phase_changed_at: string | null }>("term", `id=eq.${term}&select=phase_changed_at&limit=1`),
  ]);
  if (!ds.ok) return <TrangCan tieuDe={t("khieuNai.tieuDe")} noiDung={moTaLoi(tt, ds.errors[0], coMa)} />;
  const don = ds.data ?? [];
  const flash = docFlash(await searchParams);
  const hk = h.data;
  const cs = cuaSo(hk.phase, moc.ok ? moc.data?.[0]?.phase_changed_at ?? null : null);
  const fmt = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const conMo = don.filter((d) => d.trang_thai === "cho" || d.trang_thai === "dang_xem").length;
  const luuTru = hk.phase === "ARCHIVED";
  return (
    <div className="wrap page portal">
      <div className="page-head">
        <p className="eyebrow">{o.data.name} · {hk.name}</p>
        <h1>{t("khieuNai.tieuDe")}</h1>
        <p className="lede">{t("khieuNai.lede")}</p>
      </div>
      <FlashView flash={flash} t={tt} coMa={coMa} nhanGiaiDoan={(g) => tt(`giaiDoan.${g}`)} />
      <ThongBao loai="info" tieuDe={cs.trangThai === "mo" && cs.hetLuc
        ? t("khieuNai.dangMo", { het: fmt.format(cs.hetLuc) })
        : cs.trangThai === "chua" ? t("khieuNai.chuaMo") : t("khieuNai.daDong")} />
      <p className="muted">{t("khieuNai.conMo", { n: conMo, tong: don.length })}</p>
      {don.length === 0 ? <p>{t("khieuNai.trong")}</p> : (
        <ul className="notice-list">
          {don.map((d) => {
            const xong = d.trang_thai === "chap_nhan" || d.trang_thai === "tu_choi";
            return (
              <li key={d.id} className="notice-item">
                <p className="notice-text">
                  <strong>{d.ten || t("khieuNai.khongTen")}</strong>
                  {d.ma_hs ? <span className="muted"> · {d.ma_hs}</span> : null}{" "}
                  <span className={CHIP[d.trang_thai]}>{tt(`khieuNai.trangThai.${d.trang_thai}`)}</span>
                </p>
                <p className="muted">
                  {tt(`khieuNai.loai.${d.loai}`)}{d.buoi ? ` · ${d.buoi}` : ""} · {fmt.format(new Date(d.created_at))}
                </p>
                <p>{d.noi_dung}</p>
                {d.tra_loi && <p><span className="muted">{t("khieuNai.traLoiDaGui")} </span>{d.tra_loi}</p>}
                {(d.trang_thai === "dang_xem" || d.trang_thai === "chap_nhan") && !luuTru && (
                  <p><a href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/doi-cho?don=${d.id}`)}>{t("doiTay.tuDon")}</a></p>
                )}
                {!xong && !luuTru && (
                  <form action={xuLyKhieuNaiAction} className="form-grid">
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="org" value={org} />
                    <input type="hidden" name="term" value={term} />
                    <input type="hidden" name="id" value={d.id} />
                    <div className="field">
                      <label htmlFor={`tl-${d.id}`}>{t("khieuNai.traLoiNhan")}</label>
                      <textarea id={`tl-${d.id}`} name="tra_loi" maxLength={ND_MAX} />
                      <span className="hint">{t("khieuNai.traLoiGoiY")}</span>
                    </div>
                    <div className="row-actions">
                      <button className="btn btn-primary btn-small" type="submit" name="trang_thai" value="chap_nhan">{t("khieuNai.nut.chap_nhan")}</button>
                      <button className="btn btn-secondary btn-small" type="submit" name="trang_thai" value="tu_choi">{t("khieuNai.nut.tu_choi")}</button>
                      {d.trang_thai === "cho" && (
                        <button className="btn btn-secondary btn-small" type="submit" name="trang_thai" value="dang_xem" formNoValidate>{t("khieuNai.nut.dang_xem")}</button>
                      )}
                    </div>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="muted">{t("khieuNai.ghiChu")}</p>
      <p><a className="btn btn-secondary" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>{t("khieuNai.veTrang")}</a></p>
    </div>
  );
}
