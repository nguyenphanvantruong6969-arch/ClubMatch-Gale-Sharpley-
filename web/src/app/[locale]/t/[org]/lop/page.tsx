import { soSanhLop } from "@/lib/ten_lop";
import { ngayGio } from "@/i18n/ngay_gio";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import NutIn from "@/components/chu_nhiem/NutIn";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { chonHocKy, conPhaiNhac, tienDoLop } from "@/lib/chu_nhiem/du_lieu";
import { docDanhSachHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { tiLe } from "@/lib/ti_le";

export const dynamic = "force-dynamic";

/** B1: giáo viên chủ nhiệm xem lớp mình đã nộp đăng ký chưa và in danh sách các em chưa nộp để nhắc trên lớp. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org } = await params;
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "chuNhiem" });
  const th = await getTranslations({ locale, namespace: "hocKy" });
  const lk = await getTranslations({ locale, namespace: "bs3.lienKet" });
  const coMa = (k: string) => th.has(k as never);
  const khong = <TrangCan tieuDe={th.giu("khongTimThay.title")} noiDung={th.giu("khongTimThay.body")} />;
  if (!SLUG.test(org)) return khong;
  await requirePortal(locale as Locale, "/t/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={th.giu(`${p.loi}.title`)} noiDung={th.giu(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return khong;
  const sp = await searchParams;
  const tatCa = sp.tat_ca === "1";
  const ds = await docDanhSachHocKy(p.rest, o.data.id);
  const hk = chonHocKy(ds.data ?? [], typeof sp.hk === "string" ? sp.hk : undefined);
  const td = hk ? await tienDoLop(p.rest, hk.id) : null;
  const ngay = ngayGio(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const lien = (q: Record<string, string>) => `${hrefCong(locale, `/t/${org}/lop`)}?${new URLSearchParams(q).toString()}`;
  const d = td?.ok ? td.data : null;
  const hienThi = d ? (tatCa ? d.hoc_sinh : conPhaiNhac(d.hoc_sinh)) : [];
  return (
    <div className="wrap page portal">
      <LienKet className="crumb no-print" href={hrefCong(locale, `/t/${org}`)}>← {t.giu("quayLai")}</LienKet>
      <div className="page-head">
        <p className="chi-in">{o.data.name}</p>
        <h1>{t.giu("title")}</h1>
      </div>
      <p className="gv-lk no-print"><LienKet className="cham" href={hrefCong(locale, `/t/${org}/danh-sach?kieu=lop`)}>{t.giu("danhSachClb")}</LienKet><LienKet className="cham" href={hrefCong(locale, `/t/${org}/phieu`)}>{lk.giu("phieu")}</LienKet></p>
      {!hk ? (
        <p className="muted">{t.giu("chuaCoHocKy")}</p>
      ) : (
        <>
          {(ds.data ?? []).length > 1 && (
            <form method="get" className="form-row no-print">
              <div className="field">
                <label htmlFor="hk">{t.giu("hocKy")}</label>
                <select id="hk" name="hk" defaultValue={hk.id}>
                  {(ds.data ?? []).map((h) => (<option key={h.id} value={h.id}>{h.name}</option>))}
                </select>
              </div>
              <button type="submit" className="link-btn">{t.giu("xem")}</button>
            </form>
          )}
          {td && !td.ok ? (
            <ThongBao loai={td.errors[0]?.code === "chua_gan_lop" ? "info" : "err"} tieuDe={th.ghep((tt) => moTaLoi(tt as never, td.errors[0], coMa))} />
          ) : d ? (
            <>
              <p>
                <strong>{d.term.name}</strong>,{" "}
                {t.ghep((t, l) => [th.o(l)(`giaiDoan.${d.term.phase}` as never), d.term!.closes_at ? t("dongLuc", { luc: ngay(d.term!.closes_at, l) }) : ""].filter(Boolean).join(", "))}
              </p>
              {d.lop.length === 0 ? (
                <p className="muted">{t.giu("lopTrong")}</p>
              ) : (
                <ul className="class-progress">
                  {[...d.lop].sort((a, b) => soSanhLop(a.lop, b.lop)).map((l) => (
                    <li key={l.lop}>
                      <span className="class-name">{l.lop || t.giu("chuaXepLop")}</span>
                      <span className="seat-bar" aria-hidden="true"><span className="seat-fill" style={{ width: `${tiLe(l.da_nop, l.tong).rong}%` }} /></span>
                      <span><strong className="so-chinh">{t.ghep((t) => t("daNopTren", { a: l.da_nop, b: l.tong }))}</strong> {t.ghep((t) => `(${tiLe(l.da_nop, l.tong).chu})${l.nhap ? `, ${t("dangLam", { n: l.nhap })}` : ""}`)}</span>
                    </li>
                  ))}
                </ul>
              )}
              <section className="section" aria-labelledby="ds-hs">
                <div className="section-head">
                  <h2 id="ds-hs">{tatCa ? t.giu("tatCaTitle") : t.giu("chuaNopTitle", { n: hienThi.length })}</h2>
                  <span className="row-actions no-print">
                    <LienKet className="link-btn" href={lien({ hk: hk.id, ...(tatCa ? {} : { tat_ca: "1" }) })}>{tatCa ? t.giu("chiChuaNop") : t.giu("hienTatCa")}</LienKet>
                    <NutIn nhan={t.giu("in")} />
                  </span>
                </div>
                {hienThi.length === 0 ? (
                  <ThongBao loai="ok" tieuDe={t.giu("daNopHet")} />
                ) : (
                  <div className="table-wrap bang-du" tabIndex={0}>
                    <table>
                      <thead><tr><th className="an-hep">{t.giu("cotLop")}</th><th>{t.giu("cotTen")}</th><th className="an-hep">{t.giu("cotMa")}</th><th>{t.giu("cotTrangThai")}</th></tr></thead>
                      <tbody>
                        {hienThi.map((h, i) => (
                          <tr key={`${h.ma}-${i}`}>
                            <td className="an-hep">{h.lop || t.giu("chuaXepLop")}</td>
                            <td>{h.ten || "?"}<span className="ten-phu chi-hep">{t.ghep((t) => [h.lop || t("chuaXepLop"), h.ma].filter(Boolean).join(", "))}</span></td>
                            <td className="an-hep">{h.ma}</td>
                            <td>{t.ghep((t, l) => `${t(`trangThai.${h.trang_thai}`)}${h.luc ? `, ${ngay(h.luc, l)}` : ""}`)}</td>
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
