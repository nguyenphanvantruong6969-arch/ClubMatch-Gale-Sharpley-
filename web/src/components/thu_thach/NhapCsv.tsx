"use client";
import { dienThamSo } from "@/lib/thu_thach/cau_loi";
import { useState } from "react";
import { docCsvDiem, type DongCsv } from "@/lib/thu_thach/diem";
import type { KqCsv } from "@/lib/thu_thach/cham_diem";
import type { Loi } from "@/lib/db/rest";

/**
 * Nhập điểm từ CSV (`student_code, club, score`): đọc tệp ở trình duyệt, XEM TRƯỚC qua `nhap_diem_csv` (chưa ghi gì),
 * rồi mới ghi cả lô trong MỘT giao dịch. Có dòng lỗi thì không ghi dòng nào. Câu chữ truyền vào qua `chu` (mẫu đã dịch, chỗ trống `{ten}`).
 */
export default function NhapCsv({ chu, termId, moTaLoi }: { chu: Record<string, string>; termId: string; moTaLoi: Record<string, string> }) {
  const t = (k: string, v?: Record<string, string | number>) => dienThamSo(chu[k], v);
  const [rows, setRows] = useState<DongCsv[] | null>(null);
  const [kq, setKq] = useState<KqCsv | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [dang, setDang] = useState(false);
  const [xong, setXong] = useState(false);
  const mo = (l: Loi | undefined) => dienThamSo((l && moTaLoi[l.code]) || moTaLoi.loi_chung, l?.params);

  async function goi(r: DongCsv[], commit: boolean) {
    setDang(true);
    setLoi(null);
    try {
      const res = await fetch("/api/thu-thach/nhap-diem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ term: termId, rows: r, commit }) });
      const b = (await res.json()) as { ok: boolean; data: KqCsv | null; errors: Loi[] };
      if (b.data) setKq(b.data);
      if (!b.ok) { setLoi(mo(b.errors[0])); return; }
      if (commit) setXong(true);
    } catch {
      setLoi(moTaLoi.khong_ket_noi);
    } finally {
      setDang(false);
    }
  }

  async function chonTep(f: File | undefined) {
    setKq(null); setRows(null); setLoi(null); setXong(false);
    if (!f) return;
    const d = docCsvDiem(await f.text());
    if (!d.ok) { setLoi(mo(d.loi)); return; }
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
      {loi && <div className="notice notice-err" role="alert"><p>{loi}</p></div>}
      {kq && (
        <div className="notice notice-info" role="status">
          <p>{xong ? t("daGhi", { n: kq.n_ok }) : t("xemTruoc", { ok: kq.n_ok, loi: kq.n_error, ghide: kq.rows.filter((x) => x.replaces).length })}</p>
          {loiDong.length > 0 && (
            <ul>
              {loiDong.slice(0, 20).map((x) => <li key={x.line}>{t("dong", { dong: x.line, loi: moTaLoi[x.code ?? ""] ?? moTaLoi.loi_chung })}</li>)}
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
