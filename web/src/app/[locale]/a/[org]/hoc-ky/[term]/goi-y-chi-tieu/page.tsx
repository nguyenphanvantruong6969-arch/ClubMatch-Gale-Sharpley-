import { Fragment } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import NutIn from "@/components/chu_nhiem/NutIn";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import type { Kq } from "@/lib/db/rest";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { GIAI_DOAN } from "@/lib/hoc_ky/giai_doan";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { tinhGoiY } from "@/lib/phan_bo/chay_goi_y";
import { tiLe } from "@/lib/phan_bo/cong_bang";
import { clbTheoBuoi, coDau, yeuCauTuUrl, type GoiYChiTieu } from "@/lib/phan_bo/goi_y_chi_tieu";
import { gocHamPython } from "@/lib/phan_bo/goc";
import { hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";
/** Động cơ xếp lại cả trường sau từng bước, có thể tới gần một phút với trường lớn. */
export const maxDuration = 60;

/** CT2: gợi ý chuyển chỗ giữa các CLB cùng buổi cho kỳ sau, kèm kết quả nếu áp dụng vào kỳ này. Chỉ đọc: không có nút áp dụng. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org, term } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const g = await getTranslations({ locale, namespace: "hocKy.goiYChiTieu" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  const coMa = (k: string) => t.has(k as never);
  const khong = <TrangCan tieuDe={t("khongTimThay.title")} noiDung={t("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t(`${p.loi}.title`)} noiDung={t(`${p.loi}.body`)} />;
  const [o, h, quyen] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term), p.rest.rpc<boolean>("term_admin", { t: term })]);
  if (!o.ok || !o.data || !h.ok || !h.data || h.data.org_id !== o.data.id || quyen.data !== true) return khong;

  const daCongBo = GIAI_DOAN.indexOf(h.data.phase) >= GIAI_DOAN.indexOf("PUBLISHED");
  const yc = yeuCauTuUrl(await searchParams);
  const trang = gocHamPython();
  let kq: Kq<GoiYChiTieu> | null = null;
  if (daCongBo && (yc.loai === "de_xuat" || yc.loai === "thu")) {
    kq = trang ? await tinhGoiY(p, term, trang, yc.loai === "thu" ? yc.buoc : null)
      : { ok: false, data: null, errors: [{ code: "chua_cau_hinh", params: {} }] };
  }
  const goc = hrefCong(locale, `/a/${org}/hoc-ky/${term}/goi-y-chi-tieu`);
  const d = kq?.ok ? kq.data : null;
  const maLoi = yc.loai === "sai" ? { code: "ct1_buoc_khong_hop_le", params: {} } : kq && !d ? kq.errors[0] ?? { code: "loi_chung", params: {} } : null;
  const ten = new Map((d?.clb ?? []).map((c) => [c.ma, c.ten]));
  const nhom = clbTheoBuoi(d?.clb ?? []);
  const nutTinh = (nhan: string, chinh: boolean) => (
    <form method="get" action={goc} className="row-actions no-print">
      <input type="hidden" name="tinh" value="1" />
      <button type="submit" className={chinh ? "btn btn-primary" : "btn btn-secondary"}>{nhan}</button>
      {chinh && <span className="muted">{g("choMotLat")}</span>}
    </form>
  );
  return (
    <div className="wrap page portal">
      <a className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>← {t("congBang.veXep")}</a>
      <div className="page-head">
        <p className="eyebrow">{o.data.name} · {h.data.name}</p>
        <h1>{g("tieuDe")}</h1>
        <p className="lede">{g("lede")}</p>
      </div>
      {!daCongBo && <ThongBao loai="info" tieuDe={g("chuaCongBo")} />}
      {maLoi && <ThongBao loai="err" tieuDe={maLoi.code === "khong_tim_thay" ? g("khongCoGoi") : moTaLoi(tt, maLoi, coMa)} />}
      {daCongBo && !d && nutTinh(g("tinhNut"), true)}

      {d && (
        <>
          {d.khop === false && <ThongBao loai="info" tieuDe={g("khongKhop")} />}
          <section className="section" aria-labelledby="gy-tong">
            <h2 id="gy-tong">{d.che_do === "tu_chon" ? g("tongThu") : g("tongDeXuat")}</h2>
            {d.buoc.length === 0 ? <p>{g("khongCanDoi")}</p> : (
              <>
                <ul className="notice-list">
                  <li className="notice-item"><span className="notice-text">{g("nv1", { truoc: d.truoc.nv1, ptTruoc: tiLe(d.truoc.nv1, d.truoc.tong), sau: d.sau.nv1, ptSau: tiLe(d.sau.nv1, d.sau.tong) })}</span></li>
                  <li className="notice-item"><span className="notice-text">{g("ngoai", { truoc: d.truoc.ngoai, sau: d.sau.ngoai })}</span></li>
                  <li className="notice-item"><span className="notice-text">{g("totKem", { tot: d.so_tot_hon, kem: d.so_kem_hon })}</span></li>
                </ul>
                <p className="hint">{g("cachDem", { n: d.truoc.tong })}</p>
              </>
            )}
          </section>

          {d.buoc.length > 0 && (
            <section className="section" aria-labelledby="gy-buoc">
              <h2 id="gy-buoc">{g("cacBuoc")}</h2>
              <div className="table-wrap">
                <table className="progress-table">
                  <caption className="visually-hidden">{g("cacBuoc")}</caption>
                  <thead><tr>
                    <th scope="col">{g("cot.buoc")}</th><th scope="col">{g("cot.chuyen")}</th><th scope="col">{g("cot.nv1")}</th>
                    <th scope="col">{g("cot.tot")}</th><th scope="col">{g("cot.kem")}</th>
                  </tr></thead>
                  <tbody>
                    {d.buoc.map((b) => (
                      <tr key={b.stt}>
                        <td>{b.stt}</td>
                        <th scope="row">{g("chuyen", { k: b.k, tu: ten.get(b.tu) ?? b.tu, tuCon: b.tu_con, den: ten.get(b.den) ?? b.den, denCon: b.den_con })}</th>
                        {b.ket_qua ? <><td>{coDau(b.ket_qua.nv1_doi)}</td><td>{b.ket_qua.so_len}</td><td>{b.ket_qua.so_xuong}</td></>
                          : <td colSpan={3} className="muted">{g("khongTinhRieng")}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <section className="section" aria-labelledby="gy-clb">
            <h2 id="gy-clb">{g("theoClb")}</h2>
            <p className="muted">{g("theoClbMoTa")}</p>
            {nhom.map((n) => (
              <Fragment key={n.buoi}>
                <h3>{n.buoi}</h3>
                <div className="table-wrap">
                <table className="progress-table">
                  <caption className="visually-hidden">{n.buoi}</caption>
                  <thead><tr>
                    <th scope="col">{g("cot.clb")}</th><th scope="col">{g("cot.cho")}</th><th scope="col">{g("cot.choMoi")}</th><th scope="col">{g("cot.muonNhat")}</th>
                    <th scope="col">{g("cot.chuaDap")}</th><th scope="col">{g("cot.khongDat")}</th><th scope="col">{g("cot.trong")}</th>
                  </tr></thead>
                  <tbody>
                    {n.clb.map((c) => (
                      <tr key={c.ma}>
                        <th scope="row">{c.ten}</th><td>{c.cho}</td>
                        <td>{c.cho_moi === c.cho ? c.cho : <strong>{c.cho_moi} ({coDau(c.cho_moi - c.cho)})</strong>}</td>
                        <td>{c.nv1}</td><td>{c.chua_dap}</td><td>{c.khong_dat}</td><td>{c.trong}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </Fragment>
            ))}
          </section>

          <section className="section no-print" aria-labelledby="gy-thu">
            <h2 id="gy-thu">{g("thuTieuDe")}</h2>
            <p className="muted">{g("thuMoTa")}</p>
            <form method="get" action={goc} className="form-row">
              {(["tu", "den"] as const).map((k) => (
                <div key={k} className="field">
                  <label htmlFor={`gy-${k}`}>{g(k)}</label>
                  <select id={`gy-${k}`} name={k} required defaultValue={yc.loai === "thu" ? yc.buoc[k] : ""}>
                    <option value="" disabled>{g("chonClb")}</option>
                    {nhom.map((n) => (
                      <optgroup key={n.buoi} label={n.buoi}>{n.clb.map((c) => <option key={c.ma} value={c.ma}>{c.ten}</option>)}</optgroup>
                    ))}
                  </select>
                </div>
              ))}
              <div className="field">
                <label htmlFor="gy-k">{g("soCho")}</label>
                <input id="gy-k" name="k" type="number" inputMode="numeric" required min={1} max={999} step={1} defaultValue={yc.loai === "thu" ? yc.buoc.k : 1} />
              </div>
              <button type="submit" className="btn btn-secondary">{g("thuNut")}</button>
            </form>
            {d.che_do === "tu_chon" && nutTinh(g("veDeXuat"), false)}
          </section>
          <div className="row-actions no-print"><NutIn nhan={g("in")} /></div>
        </>
      )}
    </div>
  );
}
