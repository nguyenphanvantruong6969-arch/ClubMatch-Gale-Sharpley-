import LienKet from "@/components/LienKet";
import { getTranslations, setRequestLocale } from "next-intl/server";
import NutIn from "@/components/chu_nhiem/NutIn";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { chonHocKy, conPhaiNhac, phanTram, tienDoLop } from "@/lib/chu_nhiem/du_lieu";
import { docDanhSachHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

/** B1: giáo viên chủ nhiệm xem lớp mình đã nộp đăng ký chưa và in danh sách các em chưa nộp để nhắc trên lớp. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "chuNhiem" });
  const th = await getTranslations({ locale, namespace: "hocKy" });
  const lk = await getTranslations({ locale, namespace: "bs3.lienKet" });
  const tt = (k: string, v?: Record<string, string | number>) => th(k as never, v as never);
  const coMa = (k: string) => th.has(k as never);
  const khong = <TrangCan tieuDe={th("khongTimThay.title")} noiDung={th("khongTimThay.body")} />;
  if (!SLUG.test(org)) return khong;
  await requirePortal(locale as Locale, "/t/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={th(`${p.loi}.title`)} noiDung={th(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return khong;
  const sp = await searchParams;
  const tatCa = sp.tat_ca === "1";
  const ds = await docDanhSachHocKy(p.rest, o.data.id);
  const hk = chonHocKy(ds.data ?? [], typeof sp.hk === "string" ? sp.hk : undefined);
  const td = hk ? await tienDoLop(p.rest, hk.id) : null;
  const ngay = (s: string) => new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(s));
  const lien = (q: Record<string, string>) => `${hrefCong(locale, `/t/${org}/lop`)}?${new URLSearchParams(q).toString()}`;
  const d = td?.ok ? td.data : null;
  const hienThi = d ? (tatCa ? d.hoc_sinh : conPhaiNhac(d.hoc_sinh)) : [];
  return (
    <div className="wrap page portal">
      <LienKet className="crumb no-print" href={hrefCong(locale, `/t/${org}`)}>← {t("quayLai")}</LienKet>
      <div className="page-head">
        <p className="chi-in">{o.data.name}</p>
        <h1>{t("title")}</h1>
      </div>
      <p className="gv-lk no-print"><LienKet className="cham" href={hrefCong(locale, `/t/${org}/danh-sach?kieu=lop`)}>{t("danhSachClb")}</LienKet><LienKet className="cham" href={hrefCong(locale, `/t/${org}/phieu`)}>{lk("phieu")}</LienKet></p>
      {!hk ? (
        <p className="muted">{t("chuaCoHocKy")}</p>
      ) : (
        <>
          {(ds.data ?? []).length > 1 && (
            <form method="get" className="form-row no-print">
              <div className="field">
                <label htmlFor="hk">{t("hocKy")}</label>
                <select id="hk" name="hk" defaultValue={hk.id}>
                  {(ds.data ?? []).map((h) => (<option key={h.id} value={h.id}>{h.name}</option>))}
                </select>
              </div>
              <button type="submit" className="link-btn">{t("xem")}</button>
            </form>
          )}
          {td && !td.ok ? (
            <ThongBao loai={td.errors[0]?.code === "chua_gan_lop" ? "info" : "err"} tieuDe={moTaLoi(tt, td.errors[0], coMa)} />
          ) : d ? (
            <>
              <p>
                <strong>{d.term.name}</strong>, {th(`giaiDoan.${d.term.phase}` as never)}
                {d.term.closes_at ? `, ${t("dongLuc", { luc: ngay(d.term.closes_at) })}` : ""}
              </p>
              {d.lop.length === 0 ? (
                <p className="muted">{t("lopTrong")}</p>
              ) : (
                <ul className="class-progress">
                  {d.lop.map((l) => (
                    <li key={l.lop}>
                      <span className="class-name">{l.lop || t("chuaXepLop")}</span>
                      <meter min={0} max={l.tong} value={l.da_nop} aria-label={t("daNopTren", { a: l.da_nop, b: l.tong })} />
                      <span>{t("daNopTren", { a: l.da_nop, b: l.tong })} ({phanTram(l.da_nop, l.tong)}%){l.nhap ? `, ${t("dangLam", { n: l.nhap })}` : ""}</span>
                    </li>
                  ))}
                </ul>
              )}
              <section className="section" aria-labelledby="ds-hs">
                <div className="section-head">
                  <h2 id="ds-hs">{tatCa ? t("tatCaTitle") : t("chuaNopTitle", { n: hienThi.length })}</h2>
                  <span className="row-actions no-print">
                    <LienKet className="link-btn" href={lien({ hk: hk.id, ...(tatCa ? {} : { tat_ca: "1" }) })}>{tatCa ? t("chiChuaNop") : t("hienTatCa")}</LienKet>
                    <NutIn nhan={t("in")} />
                  </span>
                </div>
                {hienThi.length === 0 ? (
                  <ThongBao loai="ok" tieuDe={t("daNopHet")} />
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead><tr><th>{t("cotLop")}</th><th>{t("cotTen")}</th><th>{t("cotMa")}</th><th>{t("cotTrangThai")}</th></tr></thead>
                      <tbody>
                        {hienThi.map((h, i) => (
                          <tr key={`${h.ma}-${i}`}>
                            <td>{h.lop || t("chuaXepLop")}</td>
                            <td>{h.ten || "?"}</td>
                            <td>{h.ma}</td>
                            <td>{t(`trangThai.${h.trang_thai}`)}{h.luc ? `, ${ngay(h.luc)}` : ""}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
