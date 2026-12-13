import { getTranslations } from "next-intl/server";
import NutIn from "@/components/chu_nhiem/NutIn";
import { theoClb, theoLop, type DanhSachXep, type KieuDanhSach } from "@/lib/phan_bo/danh_sach";

/**
 * C5: danh sách CLB (mỗi CLB một bảng, mỗi bảng sang trang mới khi in) hoặc danh sách lớp (mỗi lớp một bảng, cột là
 * CLB của từng buổi). In / Lưu PDF bằng hộp in của trình duyệt; Excel tải từ `/api/danh-sach/<term>`.
 */
export default async function DanhSachXepView({ locale, d, kieu, lienKet }: {
  locale: string; d: DanhSachXep; kieu: KieuDanhSach; lienKet: (k: KieuDanhSach) => string;
}) {
  const t = await getTranslations({ locale, namespace: "danhSach" });
  const clb = theoClb(d);
  const lop = theoLop(d);
  const co = { clb: clb.length > 0, lop: lop.length > 0 };
  const k: KieuDanhSach = co[kieu] ? kieu : co.clb ? "clb" : "lop";
  if (!co.clb && !co.lop) return <p>{t("trong")}</p>;
  const ngat = (i: number) => (i > 0 ? { breakBefore: "page" as const } : undefined);
  return (
    <>
      <nav className="row-actions no-print" aria-label={t("chonKieu")}>
        {(["clb", "lop"] as const).filter((x) => co[x]).map((x) => (
          <a key={x} href={lienKet(x)} aria-current={x === k ? "page" : undefined}
            className={x === k ? "btn btn-primary btn-small" : "btn btn-secondary btn-small"}>{t(`kieu.${x}`)}</a>
        ))}
      </nav>
      <div className="row-actions no-print">
        <NutIn nhan={t("inPdf")} />
        <a className="btn btn-secondary" href={`/api/danh-sach/${d.term.id}?kieu=${k}&lang=${locale === "en" ? "en" : "vi"}`} download>{t("taiExcel")}</a>
      </div>
      <p className="muted no-print">{t("goiYIn")}</p>
      {k === "clb" ? clb.map((c, i) => (
        <section key={c.id} className="section" style={ngat(i)} aria-labelledby={`c-${c.id}`}>
          <h2 id={`c-${c.id}`}>{c.name}</h2>
          <p className="muted">{d.term.name}{c.buoi ? ` · ${c.buoi}` : ""} · {t("soEm", { n: c.hocSinh.length })}</p>
          {c.hocSinh.length === 0 ? <p>{t("clbTrong")}</p> : (
            <div className="table-wrap">
              <table className="progress-table">
                <thead><tr><th scope="col">{t("cot.stt")}</th><th scope="col">{t("cot.ten")}</th><th scope="col">{t("cot.ma")}</th><th scope="col">{t("cot.lop")}</th><th scope="col">{t("cot.kyTen")}</th></tr></thead>
                <tbody>
                  {c.hocSinh.map((h, j) => (
                    <tr key={`${h.k}-${h.day_id}`}><td>{j + 1}</td><td>{h.ten || t("khongTen")}</td><td>{h.ma}</td><td>{h.lop}</td><td /></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )) : lop.map((l, i) => (
        <section key={l.lop || "-"} className="section" style={ngat(i)} aria-labelledby={`l-${i}`}>
          <h2 id={`l-${i}`}>{l.lop || t("khongLop")}</h2>
          <p className="muted">{d.term.name} · {t("soEm", { n: l.dong.length })}</p>
          <div className="table-wrap">
            <table className="progress-table">
              <thead>
                <tr><th scope="col">{t("cot.stt")}</th><th scope="col">{t("cot.ten")}</th><th scope="col">{t("cot.ma")}</th>
                  {d.buoi.map((b) => <th key={b.id} scope="col">{b.label}</th>)}</tr>
              </thead>
              <tbody>
                {l.dong.map((x, j) => (
                  <tr key={`${x.ma}-${j}`}><td>{j + 1}</td><td>{x.ten || t("khongTen")}</td><td>{x.ma}</td>
                    {x.clb.map((c, m) => <td key={m}>{c ?? <span className="muted">{t("chuaCoCho")}</span>}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  );
}
