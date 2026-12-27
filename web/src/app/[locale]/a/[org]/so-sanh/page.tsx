import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import BieuDoCot from "@/components/so_sanh/BieuDoCot";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { dongKy, docSoSanh, huongDoi, xuHuongClb, type DongKy } from "@/lib/phan_bo/so_sanh_ky";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

/**
 * BS4: so sánh các học kỳ của trường cạnh nhau. Chỉ đọc. Mặc định chỉ học kỳ đã công bố (lần xếp đã chọn, mỗi kỳ một);
 * `?thu=1` thêm học kỳ chưa công bố, các cột và dòng đó ghi «mô phỏng». Cơ sở dữ liệu chưa có `so_sanh_hoc_ky` thì trang báo lỗi
 * chung, không vỡ.
 */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org } = await params;
  const locale = await getLocale();
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "bs4" });
  const th = await getTranslations({ locale, namespace: "hocKy" });
  const khong = <TrangCan tieuDe={th.giu("khongTimThay.title")} noiDung={th.giu("khongTimThay.body")} />;
  if (!SLUG.test(org)) return khong;
  await requirePortal(locale as Locale, "/a/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={th.giu(`${p.loi}.title`)} noiDung={th.giu(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return khong;
  const sp = await searchParams;
  const gomThu = (Array.isArray(sp.thu) ? sp.thu[0] : sp.thu) === "1";
  const kq = await docSoSanh(p.rest, o.data.id, gomThu);
  const goc = hrefCong(locale, `/a/${org}/so-sanh`);
  const dau = (
    <>
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky`)}>← {t.giu("veHocKy")}</LienKet>
      <div className="page-head">
        <h1>{t.giu("tieuDe")}</h1>
        <p className="lede">{t.giu("lede")}</p>
      </div>
    </>
  );
  const chuyen = (
    <LienKet className="bs4-lien-ket" href={gomThu ? goc : `${goc}?thu=1`}>{gomThu ? t.giu("gomThuBo") : t.giu("gomThu")}</LienKet>
  );
  if (!kq.ok || !kq.data) {
    const e = kq.errors[0];
    const loi = e && t.has(`loi.${e.code}` as never) ? t.giu(`loi.${e.code}` as never) : moTaLoi(th.long, e, (k) => th.has(k as never));
    return <div className="wrap page portal">{dau}<ThongBao loai="info" tieuDe={loi} /></div>;
  }
  const { ky, toi_thieu } = kq.data;
  const hang = dongKy(ky);
  const coMoPhong = hang.some((h) => h.moPhong);
  if (hang.length === 0) {
    return (
      <div className="wrap page portal">
        {dau}
        <ThongBao loai="info" tieuDe={t.giu("chuaCo")} />
        <p className="muted">{t.giu("chuaCoGhiChu")}</p>
        <p>{chuyen}</p>
      </div>
    );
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
      {coMoPhong && <ThongBao loai="info" tieuDe={t.giu("canhBaoMoPhong")} />}
      <p className="muted">{t.giu("donVi", { n: toi_thieu })}</p>
      <p className="bs4-hang-lien-ket">{chuyen}<a className="bs4-lien-ket" href={xuat}>{t.giu("xuat")}</a></p>

      <section className="section" aria-labelledby="ss-ve">
        <h2 id="ss-ve">{t.giu("bieuDo.tieuDe")}</h2>
        {coMoPhong && <p className="muted">{t.giu("bieuDo.gachCheo")}</p>}
        <div className="bs4-luoi">
          {chiSo.map((c) => {
            const h = huongDoi(c.chuoi, c.ma === "hailong" ? 0.05 : c.ma === "khieuNai" ? 1 : 0.5);
            return (
              <div key={c.ma}>
                <BieuDoCot ten={t(`bieuDo.${c.ma}` as never)} max={c.max} dinhDang={c.dinhDang} khongDu={t("bieuDo.khongDu")}
                  cot={hang.map((x, i) => ({ nhan: nhanKy(x), v: c.chuoi[i], moPhong: x.moPhong }))} />
                {h && <p className="muted">{t.giu(`bieuDo.${h}` as never)}</p>}
              </div>
            );
          })}
        </div>
      </section>

      <section className="section" aria-labelledby="ss-bang">
        <h2 id="ss-bang">{t.giu("bang.tieuDe")}</h2>
        <div className="table-wrap" tabIndex={0} role="region" aria-labelledby="ss-bang">
          <table className="progress-table">
            <caption className="visually-hidden">{t.giu("bang.tieuDe")}</caption>
            <thead>
              <tr>
                <th scope="col">{t.giu("bang.ky")}</th><th scope="col" className="cot-so">{t.giu("bang.em")}</th><th scope="col" className="cot-so">{t.giu("bang.luot")}</th>
                <th scope="col" className="cot-so">{t.giu("bang.nv1")}</th><th scope="col" className="cot-so">{t.giu("bang.top2")}</th><th scope="col" className="cot-so">{t.giu("bang.chuaCo")}</th>
                <th scope="col" className="cot-so">{t.giu("bang.bocTham")}</th><th scope="col" className="cot-so">{t.giu("bang.hailong")}</th><th scope="col" className="cot-so">{t.giu("bang.khieuNai")}</th>
              </tr>
            </thead>
            <tbody>
              {hang.map((h) => (
                <tr key={h.term_id}>
                  <th scope="row">{nhanKy(h)}</th><td className="cot-so">{h.soEm}</td><td className="cot-so">{h.n}</td>
                  <td className="cot-so">{pc(h.nv1)}</td><td className="cot-so">{pc(h.top2)}</td><td className="cot-so">{pc(h.chuaCo)}</td><td className="cot-so">{pc(h.bocTham)}</td>
                  <td className="cot-so">{h.hailong ?? t.giu("bang.khongDu", { n: toi_thieu })}</td><td className="cot-so">{h.khieuNai}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {clb.length > 0 && (
        <section className="section" aria-labelledby="ss-clb">
          <h2 id="ss-clb">{t.giu("clb.tieuDe")}</h2>
          <p className="muted">{t.giu("clb.lede")}</p>
          <div className="table-wrap" tabIndex={0} role="region" aria-labelledby="ss-clb">
            <table className="progress-table">
              <caption className="visually-hidden">{t.giu("clb.tieuDe")}</caption>
              <thead><tr><th scope="col">{t.giu("clb.ten")}</th>{hang.map((h) => <th scope="col" key={h.term_id}>{nhanKy(h)}</th>)}</tr></thead>
              <tbody>
                {clb.map((c) => (
                  <tr key={c.ten}>
                    <th scope="row">{c.ten}</th>
                    {c.diem.map((d, i) => (
                      <td key={hang[i].term_id}>
                        {d === null ? t.giu("clb.khongCo") : d.tiSo === null ? t.giu("clb.choKhong", { nhuCau: d.nhuCau }) : (
                          <>{t.giu("clb.cho", { nhuCau: d.nhuCau, cho: d.cho })}<br /><span className="muted">{t.giu("clb.tiSo", { v: d.tiSo })}</span></>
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
