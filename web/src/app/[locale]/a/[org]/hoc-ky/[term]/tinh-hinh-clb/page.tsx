import { getTranslations, setRequestLocale } from "next-intl/server";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docTinhHinh, ngayHien, phanTram } from "@/lib/phan_bo/tinh_hinh";
import { hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

/** QL1: tỉ lệ có mặt, xu hướng và CLB lâu chưa điểm danh. Chỉ đọc; không xếp hạng CLB. */
export default async function Page({ params }: { params: Promise<{ locale: string; org: string; term: string }> }) {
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
  const r = await docTinhHinh(p.rest, term);
  const goc = hrefCong(locale, `/a/${org}/hoc-ky/${term}`);
  const dau = (
    <>
      <a className="crumb" href={`${goc}/phan-bo`}>← {t("tinhHinh.veXep")}</a>
      <div className="page-head">
        <p className="eyebrow">{o.data.name} · {h.data.name}</p>
        <h1>{t("tinhHinh.tieuDe")}</h1>
        <p className="lede">{t("tinhHinh.lede")}</p>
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
  return (
    <div className="wrap page portal">
      {dau}
      <p className="muted">{t("tinhHinh.luuY")}</p>
      {clb.length === 0 ? <p>{t("tinhHinh.khongCoClb")}</p> : (
        <div className="table-wrap">
          <table className="progress-table">
            <caption className="visually-hidden">{t("tinhHinh.tieuDe")}</caption>
            <thead>
              <tr>
                {(["clb", "canXem", "tiLe", "xuHuong", "buoiCuoi", "soBuoi", "hocSinh", "buoi"] as const).map((k) => (
                  <th scope="col" key={k}>{t(`tinhHinh.cot.${k}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {clb.map((c) => {
                const pt = phanTram(c.ti_le);
                const cuoi = phanTram(c.ti_le_3_cuoi);
                const truoc = phanTram(c.ti_le_3_truoc);
                return (
                  <tr key={c.id}>
                    <th scope="row"><a href={`${goc}/diem-danh/${c.id}`}>{c.name}</a></th>
                    <td>
                      {c.co.length === 0 ? <span className="muted">{t("tinhHinh.khongCo")}</span>
                        : c.co.map((x) => <span key={x} className="chip chip-selective">{t(`tinhHinh.co.${x}`)}</span>)}
                    </td>
                    <td>
                      {pt === null ? t("tinhHinh.chuaDiemDanh") : (
                        <>
                          <strong>{pt}%</strong>
                          <br />
                          <span className="hint">{t("tinhHinh.luot", { co: c.co_mat, vang: c.vang, phep: c.vang_phep })}</span>
                        </>
                      )}
                    </td>
                    <td>{cuoi === null || truoc === null ? <span className="muted">{t("tinhHinh.chuaDuBuoi")}</span> : t("tinhHinh.xuHuong", { cuoi: `${cuoi}%`, truoc: `${truoc}%` })}</td>
                    <td>{c.buoi_cuoi ? ngayHien(c.buoi_cuoi, locale) : t("tinhHinh.chuaDiemDanh")}</td>
                    <td>{c.so_buoi}</td>
                    <td>{c.so_em}</td>
                    <td>{c.buoi ?? ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="hint">{t("tinhHinh.giaiThich")}</p>
    </div>
  );
}
