"use client";
import { useLocale } from "next-intl";
import { giuChu } from "@/i18n/giu_cho";
import { dienThamSo } from "@/lib/thu_thach/cau_loi";
import { useState } from "react";
import { docCsvDiem, type DongCsv } from "@/lib/thu_thach/diem";
import type { KqCsv } from "@/lib/thu_thach/cham_diem";
import type { Loi } from "@/lib/db/rest";

/** Mẫu câu đã dịch (`mau`) và lời báo lỗi theo mã (`loi`), cho ngôn ngữ đang xem và ngôn ngữ kia. */
export type ChuCsv = { mau: Record<string, string>; loi: Record<string, string> };
export type BoChuCsv = { nay: ChuCsv; kia: ChuCsv };

/**
 * Nhập điểm từ CSV (`student_code, club, score`): đọc tệp ở trình duyệt, XEM TRƯỚC qua `nhap_diem_csv` (chưa ghi gì),
 * rồi mới ghi cả lô trong MỘT giao dịch. Có dòng lỗi thì không ghi dòng nào. Câu chữ truyền vào qua `chu` (mẫu đã dịch, chỗ trống `{ten}`).
 */
export default function NhapCsv({ chu, termId }: { chu: BoChuCsv; termId: string }) {
  const l = useLocale();
  /** Chữ đang hiện, chừa chỗ cho bản kia. */
  const g = (f: (c: ChuCsv) => string) => giuChu(f(chu.nay), f(chu.kia), l);
  const t = (k: string, v?: Record<string, string | number>) => g((c) => dienThamSo(c.mau[k], v));
  const [rows, setRows] = useState<DongCsv[] | null>(null);
  const [kq, setKq] = useState<KqCsv | null>(null);
  const [loi, setLoi] = useState<Loi | null>(null);
  const [dang, setDang] = useState(false);
  const [xong, setXong] = useState(false);

  async function goi(r: DongCsv[], commit: boolean) {
    setDang(true);
    setLoi(null);
    try {
      const res = await fetch("/api/thu-thach/nhap-diem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ term: termId, rows: r, commit }) });
      const b = (await res.json()) as { ok: boolean; data: KqCsv | null; errors: Loi[] };
      if (b.data) setKq(b.data);
      if (!b.ok) { setLoi(b.errors[0] ?? { code: "loi_chung", params: {} }); return; }
      if (commit) setXong(true);
    } catch {
      setLoi({ code: "khong_ket_noi", params: {} });
    } finally {
      setDang(false);
    }
  }

  async function chonTep(f: File | undefined) {
    setKq(null); setRows(null); setLoi(null); setXong(false);
    if (!f) return;
    const d = docCsvDiem(await f.text());
    if (!d.ok) { setLoi(d.loi); return; }
    setRows(d.rows);
    await goi(d.rows, false);
  }

  const loiDong = kq?.rows.filter((x) => x.status === "error") ?? [];
  return (
    <div className="form-grid">
      <div className="field">
        <label htmlFor="csv-diem">{t("tep")}</label>
        <input id="csv-diem" type="file" accept=".csv,text/csv,text/plain" onChange={(e) => void chonTep(e.target.files?.[0])} disabled={dang} />
        <p className="muted">{t("dinhDang")}</p>
      </div>
      {loi && <div className="notice notice-err" role="alert"><p>{g((c) => dienThamSo(c.loi[loi.code] ?? c.loi.loi_chung, loi.params))}</p></div>}
      {kq && (
        <div className="notice notice-info" role="status">
          <p>{xong ? t("daGhi", { n: kq.n_ok }) : t("xemTruoc", { ok: kq.n_ok, loi: kq.n_error, ghide: kq.rows.filter((x) => x.replaces).length })}</p>
          {loiDong.length > 0 && (
            <ul>
              {loiDong.slice(0, 20).map((x) => <li key={x.line}>{g((c) => dienThamSo(c.mau.dong, { dong: x.line, loi: c.loi[x.code ?? ""] ?? c.loi.loi_chung }))}</li>)}
            </ul>
          )}
        </div>
      )}
      {rows && kq && !xong && kq.n_error === 0 && kq.n_ok > 0 && (
        <div className="row-actions">
          <button type="button" className="btn btn-primary" disabled={dang} onClick={() => void goi(rows, true)}>{t("ghi", { n: kq.n_ok })}</button>
        </div>
      )}
    </div>
  );
}
