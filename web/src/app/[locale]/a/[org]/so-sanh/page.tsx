import { getTranslations, setRequestLocale } from "next-intl/server";
import BieuDoCot from "@/components/so_sanh/BieuDoCot";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { dongKy, docSoSanh, huongDoi, xuHuongClb, type DongKy } from "@/lib/phan_bo/so_sanh_ky";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

/**
 * BS4: so sánh các học kỳ của trường cạnh nhau. Chỉ đọc. Mặc định chỉ học kỳ đã công bố (lần xếp đã chọn, mỗi kỳ một);
 * `?thu=1` thêm học kỳ chưa công bố, các cột và dòng đó ghi «mô phỏng».
 */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "bs4" });
  const th = await getTranslations({ locale, namespace: "hocKy" });
  const tt = (k: string, v?: Record<string, string | number>) => th(k as never, v as never);
  const khong = <TrangCan tieuDe={th("khongTimThay.title")} noiDung={th("khongTimThay.body")} />;
  if (!SLUG.test(org)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={th(`${p.loi}.title`)} noiDung={th(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return khong;
  const sp = await searchParams;
  const gomThu = (Array.isArray(sp.thu) ? sp.thu[0] : sp.thu) === "1";
  const kq = await docSoSanh(p.rest, o.data.id, gomThu);
  const goc = hrefCong(locale, `/a/${org}/so-sanh`);
  const ve = hrefCong(locale, `/a/${org}/hoc-ky`);
  const dau = (
    <>
      <a className="crumb" href={ve}>← {t("veHocKy")}</a>
      <div className="page-head">
        <p className="eyebrow">{o.data.name}</p>
        <h1>{t("tieuDe")}</h1>
        <p className="lede">{t("lede")}</p>
      </div>
    </>
  );
  if (!kq.ok || !kq.data) {
    return <div className="wrap page portal">{dau}<ThongBao loai="info" tieuDe={moTaLoi(tt, kq.errors[0], (k) => th.has(k as never))} /></div>;
  }
  const { ky, toi_thieu } = kq.data;
  const hang = dongKy(ky);
  const coMoPhong = hang.some((h) => h.moPhong);
  const chuyen = (
    <p><a className="btn btn-secondary" href={gomThu ? goc : `${goc}?thu=1`}>{gomThu ? t("gomThuBo") : t("gomThu")}</a></p>
  );
  if (hang.length === 0) {
    return <div className="wrap page portal">{dau}<ThongBao loai="info" tieuDe={t("chuaCo")} /><p className="muted">{t("chuaCoGhiChu")}</p>{chuyen}</div>;
  }
  const nhanKy = (h: DongKy) => (h.moPhong ? `${h.ten} (${t("moPhong")})` : h.ten);
  const pc = (v: number) => `${v}%`;
  const so = (v: number) => String(v);
  const chiSo: { ma: string; chuoi: (number | null)[]; max: number; dinhDang: (v: number) => string }[] = [
    { ma: "nv1", chuoi: hang.map((h) => h.nv1), max: 100, dinhDang: pc },
    { ma: "top2", chuoi: hang.map((h) => h.top2), max: 100, dinhDang: pc },
    { ma: "chuaCo", chuoi: hang.map((h) => h.chuaCo), max: 100, dinhDang: pc },
    { ma: "bocTham", chuoi: hang.map((h) => h.bocTham), max: 100, dinhDang: pc },
    { ma: "hailong", chuoi: hang.map((h) => h.hailong), max: 3, dinhDang: so },
    { ma: "khieuNai", chuoi: hang.map((h) => h.khieuNai), max: Math.max(1, ...hang.map((h) => h.khieuNai)), dinhDang: so },
  ];
  const clb = xuHuongClb(ky);
  const xuat = `/api/so-sanh/${org}?lang=${locale}${gomThu ? "&thu=1" : ""}`;
  return (
    <div className="wrap page portal">
      {dau}
      {coMoPhong && <ThongBao loai="info" tieuDe={t("canhBaoMoPhong")} />}
      <p className="muted">{t("donVi", { n: toi_thieu })}</p>
      <p><a className="btn btn-secondary" href={gomThu ? goc : `${goc}?thu=1`}>{gomThu ? t("gomThuBo") : t("gomThu")}</a> <a className="btn btn-secondary" href={xuat}>{t("xuat")}</a></p>

      <section className="section" aria-labelledby="ss-ve">
        <h2 id="ss-ve">{t("bieuDo.tieuDe")}</h2>
        {coMoPhong && <p className="hint">{t("bieuDo.gachCheo")}</p>}
        <div style={{ display: "grid", gap: "var(--s-lg)", gridTemplateColumns: "repeat(auto-fit, minmax(16rem, 1fr))" }}>
          {chiSo.map((c) => {
            const h = huongDoi(c.chuoi, c.ma === "hailong" ? 0.05 : c.ma === "khieuNai" ? 1 : 0.5);
            const ten = t(`bieuDo.${c.ma}` as never);
            const chuoi = hang.map((x, i) => `${nhanKy(x)}: ${c.chuoi[i] === null ? t("bieuDo.khongDu") : c.dinhDang(c.chuoi[i] as number)}`).join("; ");
            return (
              <div key={c.ma}>
                <BieuDoCot ten={ten} max={c.max} dinhDang={c.dinhDang} idMau={`bs4-${c.ma}`}
                  moTa={t("bieuDo.moTa", { ten, chuoi })}
                  cot={hang.map((x, i) => ({ nhan: x.moPhong ? `${x.ten} (${t("moPhong")})` : x.ten, v: c.chuoi[i], moPhong: x.moPhong }))} />
                {h && <p className="muted">{t(`bieuDo.${h}` as never)}</p>}
              </div>
            );
          })}
        </div>
      </section>

      <section className="section" aria-labelledby="ss-bang">
        <h2 id="ss-bang">{t("bang.tieuDe")}</h2>
        <div className="table-wrap">
          <table className="progress-table">
            <caption className="visually-hidden">{t("bang.tieuDe")}</caption>
            <thead>
              <tr>
                <th scope="col">{t("bang.ky")}</th><th scope="col">{t("bang.em")}</th><th scope="col">{t("bang.luot")}</th>
                <th scope="col">{t("bang.nv1")}</th><th scope="col">{t("bang.top2")}</th><th scope="col">{t("bang.chuaCo")}</th>
                <th scope="col">{t("bang.bocTham")}</th><th scope="col">{t("bang.hailong")}</th><th scope="col">{t("bang.khieuNai")}</th>
              </tr>
            </thead>
            <tbody>
              {hang.map((h) => (
                <tr key={h.term_id}>
                  <th scope="row">{nhanKy(h)}</th><td>{h.soEm}</td><td>{h.n}</td>
                  <td>{pc(h.nv1)}</td><td>{pc(h.top2)}</td><td>{pc(h.chuaCo)}</td><td>{pc(h.bocTham)}</td>
                  <td>{h.hailong ?? t("bang.khongDu", { n: toi_thieu })}</td><td>{h.khieuNai}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {clb.length > 0 && (
        <section className="section" aria-labelledby="ss-clb">
          <h2 id="ss-clb">{t("clb.tieuDe")}</h2>
          <p className="muted">{t("clb.lede")}</p>
          <div className="table-wrap">
            <table className="progress-table">
              <caption className="visually-hidden">{t("clb.tieuDe")}</caption>
              <thead><tr><th scope="col">{t("clb.ten")}</th>{hang.map((h) => <th scope="col" key={h.term_id}>{nhanKy(h)}</th>)}</tr></thead>
              <tbody>
                {clb.map((c) => (
                  <tr key={c.ten}>
                    <th scope="row">{c.ten}</th>
                    {c.diem.map((d, i) => (
                      <td key={hang[i].term_id}>
                        {d === null ? t("clb.khongCo") : d.tiSo === null ? t("clb.choKhong", { nhuCau: d.nhuCau }) : (
                          <>{t("clb.cho", { nhuCau: d.nhuCau, cho: d.cho })}<br /><span className="muted">{t("clb.tiSo", { v: d.tiSo })}</span></>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
