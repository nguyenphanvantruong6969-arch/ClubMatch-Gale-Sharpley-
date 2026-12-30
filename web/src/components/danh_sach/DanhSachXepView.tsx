import LienKet from "@/components/LienKet";
import VachTab from "@/components/VachTab";
import { getTranslations } from "@/i18n/dich_may_chu";
import type { ReactNode } from "react";
import NutIn from "@/components/chu_nhiem/NutIn";
import EmptyState from "@/components/ui/EmptyState";
import {
  cacLop, dangLoc, demHocSinh, locDanhSach, LOP_TRONG, thamSoLoc, theoClb, theoLop, type DanhSachXep, type KieuDanhSach, type LocDanhSach,
} from "@/lib/phan_bo/danh_sach";

/**
 * C5: danh sách CLB (mỗi CLB một bảng, mỗi bảng sang trang mới khi in) hoặc danh sách lớp (mỗi lớp một bảng, cột là
 * CLB của từng buổi). In / Lưu PDF bằng hộp in của trình duyệt; Excel tải từ `/api/danh-sach/<term>`.
 * PX25: tìm và lọc lớp bằng URL (không cần JavaScript). Bản in theo bộ lọc và ghi rõ điều đó; Excel luôn đủ.
 */
export default async function DanhSachXepView({ locale, d, kieu, goc, giu = {}, loc, dau }: {
  locale: string; d: DanhSachXep; kieu: KieuDanhSach;
  /** Đường dẫn trang và các tham số phải giữ khi lọc hay đổi kiểu (ví dụ học kỳ đang xem). */
  goc: string; giu?: Record<string, string>; loc: LocDanhSach;
  /** Việc của trang gọi (liên kết, chọn học kỳ), đứng đầu cùng thanh công cụ. */
  dau?: ReactNode;
}) {
  const t = await getTranslations({ locale, namespace: "danhSach" });
  const co = { clb: theoClb(d).length > 0, lop: theoLop(d).length > 0 };
  const k: KieuDanhSach = co[kieu] ? kieu : co.clb ? "clb" : "lop";
  if (!co.clb && !co.lop) return <>{dau}<p>{t.giu("trong")}</p></>;
  const lienKet = (x: KieuDanhSach, l?: LocDanhSach) => `${goc}?${new URLSearchParams({ ...giu, kieu: x, ...(l ? thamSoLoc(l) : {}) })}`;
  const coLoc = dangLoc(loc);
  const xem = locDanhSach(d, loc);
  const clb = theoClb(xem).filter((c) => !coLoc || c.hocSinh.length > 0);
  const lop = theoLop(xem);
  const n = demHocSinh(xem, k);
  const kia: KieuDanhSach = k === "clb" ? "lop" : "clb";
  const soKia = coLoc && n === 0 && co[kia] ? demHocSinh(xem, kia) : 0;
  const dsLop = cacLop(d);
  const ngat = (i: number) => (i > 0 ? { breakBefore: "page" as const } : undefined);
  return (
    <>
      <div className="ds-thanh no-print">
        {dau}
        <nav className="portal-tabs" aria-label={t("chonKieu")}>
          {(["clb", "lop"] as const).filter((x) => co[x]).map((x) => (
            <LienKet key={x} href={lienKet(x, loc)} aria-current={x === k ? "page" : undefined}>{t.giu(`kieu.${x}`)}</LienKet>
          ))}
          <VachTab />
        </nav>
        <div className="field">
          <div className="row-actions">
            <NutIn nhan={t.giu("inPdf")} />
            <a className="link-btn" href={`/api/danh-sach/${d.term.id}?kieu=${k}&lang=${locale === "en" ? "en" : "vi"}`} download>{t.giu("taiExcel")}</a>
          </div>
        </div>
        <form method="get" action={goc} className="form-row" role="search">
          {Object.entries({ ...giu, kieu: k }).map(([ten, v]) => <input key={ten} type="hidden" name={ten} value={v} />)}
          <div className="field">
            <label htmlFor="tim">{t.giu("loc.tim")}</label>
            <input id="tim" name="tim" type="search" defaultValue={loc.tim} maxLength={80} placeholder={t("loc.timGoiY")} />
          </div>
          {dsLop.length > 1 && (
            <div className="field">
              <label htmlFor="lop">{t.giu("loc.lop")}{t.chon((t) => [t("loc.moiLop"), dsLop.includes("") ? t("khongLop") : ""])}</label>
              <select id="lop" name="lop" defaultValue={thamSoLoc(loc).lop ?? ""}>
                <option value="">{t("loc.moiLop")}</option>
                {dsLop.map((x) => <option key={x || LOP_TRONG} value={x || LOP_TRONG}>{x || t("khongLop")}</option>)}
              </select>
            </div>
          )}
          <button className="link-btn" type="submit">{t.giu("loc.nut")}</button>
        </form>
      </div>
      {coLoc && n > 0 && (
        <p role="status">{t.doan((t) => <>{t("loc.ketQua", { n, tong: demHocSinh(d, k) })}{" "}
          <span className="no-print"><LienKet href={lienKet(k)}>{t("loc.xoa")}</LienKet> <span className="muted">{t("loc.ghiChu")}</span></span></>)}</p>
      )}
      {coLoc && n === 0 && (
        <EmptyState tieuDe={t.giu("loc.khongThay")} moTa={soKia > 0 ? t.giu(`loc.oKieuKia.${kia}`, { n: soKia }) : t.giu("loc.khongThayMoTa")}
          hanhDong={<span className="row-actions">
            {soKia > 0 && <LienKet className="link-btn" href={lienKet(kia, loc)}>{t.giu(`loc.sangKieu.${kia}`)}</LienKet>}
            <LienKet href={lienKet(k)}>{t.giu("loc.xoa")}</LienKet>
          </span>} />
      )}
      {k === "clb" ? clb.map((c, i) => (
        <section key={c.id} className="section" style={ngat(i)} aria-labelledby={`c-${c.id}`}>
          <h2 id={`c-${c.id}`}>{c.name}</h2>
          <p className="muted">{t.ghep((t) => `${d.term.name}${c.buoi ? `, ${c.buoi}` : ""}, ${t("soEm", { n: c.hocSinh.length })}`)}</p>
          {c.hocSinh.length === 0 ? <p>{t.giu("clbTrong")}</p> : (
            <div className="table-wrap" tabIndex={0}>
              <table className="progress-table">
                <thead><tr><th scope="col">{t.giu("cot.stt")}</th><th scope="col">{t.giu("cot.ten")}</th><th scope="col" className="an-hep">{t.giu("cot.ma")}</th><th scope="col" className="an-hep">{t.giu("cot.lop")}</th><th scope="col" className="an-hep">{t.giu("cot.kyTen")}</th></tr></thead>
                <tbody>
                  {c.hocSinh.map((h, j) => (
                    <tr key={`${h.k}-${h.day_id}`}><td>{j + 1}</td><td>{h.ten || t.giu("khongTen")}<span className="ten-phu chi-hep">{[h.lop, h.ma].filter(Boolean).join(", ")}</span></td><td className="an-hep">{h.ma}</td><td className="an-hep">{h.lop}</td><td className="an-hep" /></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )) : lop.map((l, i) => (
        <section key={l.lop || "-"} className="section" style={ngat(i)} aria-labelledby={`l-${i}`}>
          <h2 id={`l-${i}`}>{l.lop || t.giu("khongLop")}</h2>
          <p className="muted">{t.ghep((t) => `${d.term.name}, ${t("soEm", { n: l.dong.length })}`)}</p>
          <div className="table-wrap" tabIndex={0}>
            <table className="progress-table bang-lop">
              <thead>
                <tr><th scope="col">{t.giu("cot.stt")}</th><th scope="col">{t.giu("cot.ten")}</th><th scope="col" className="an-hep">{t.giu("cot.ma")}</th>
                  {d.buoi.map((b) => <th key={b.id} scope="col">{b.label}</th>)}</tr>
              </thead>
              <tbody>
                {l.dong.map((x, j) => (
                  <tr key={`${x.ma}-${j}`}><td>{j + 1}</td><td>{x.ten || t.giu("khongTen")}<span className="ten-phu chi-hep">{x.ma}</span></td><td className="an-hep">{x.ma}</td>
                    {x.clb.map((c, m) => <td key={m}>{c ?? <span className="muted">{t.giu("chuaCoCho")}</span>}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  );
}
