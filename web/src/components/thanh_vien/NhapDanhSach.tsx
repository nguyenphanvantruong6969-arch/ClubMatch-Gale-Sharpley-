"use client";
import { useState, useTransition } from "react";
import { useLocale } from "next-intl";
import { giuChu } from "@/i18n/giu_cho";
import DongCho from "@/components/ui/DongCho";
import NutGui from "@/components/ui/NutGui";
import { docDanhSach, type DongNhap, type KetQuaDoc } from "@/lib/thanh_vien/csv";
import type { Kq } from "@/lib/db/rest";
import type { KetQuaNhap } from "@/lib/thanh_vien/du_lieu";

/** Chữ đã dịch sẵn ở máy chủ (thành phần phía trình duyệt không tải bộ dịch). */
export interface ChuNhap {
  chonTep: string; dan: string; danHint: string; doc: string; xemTruoc: string; nhap: string; dangXuLy: string;
  cot: string; dong: string; email: string; ten: string; lop: string; ma: string; loi: string;
  tomTat: string; khongLoi: string; daNhap: string; conLoi: string; chiHien: string; chuaCoGi: string;
  loiMa: Record<string, string>;
}

type Phan = { kq: KetQuaDoc; may: Kq<KetQuaNhap> | null; daGhi: boolean };

/** Ô tệp và ô dán không rộng hơn khung (điện thoại) và không kéo quá một cột đọc (máy tính). */
const O_RONG = { inlineSize: "100%", maxInlineSize: "40rem", minInlineSize: 0, gridTemplateColumns: "minmax(0, 1fr)" } as const;

const thay = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

export default function NhapDanhSach({ orgId, chu, kia, hanhDong }: {
  orgId: string; chu: ChuNhap; kia: ChuNhap; hanhDong: (orgId: string, rows: DongNhap[], xemTruoc: boolean) => Promise<Kq<KetQuaNhap>>;
}) {
  const [van, setVan] = useState("");
  const [phan, setPhan] = useState<Phan | null>(null);
  const [dang, batDau] = useTransition();
  // BT16 (L22): nút xem trước luôn bấm được; bấm khi chưa có gì thì nói còn thiếu gì.
  const [thieu, setThieu] = useState(false);

  const l = useLocale();
  const g = (f: (c: ChuNhap) => string) => giuChu(f(chu), f(kia), l);
  const loiChu = (code: string, v: Record<string, string | number> = {}) => (c: ChuNhap) => thay(c.loiMa[code] ?? c.loiMa.loi_chung ?? code, v);

  function xemTruoc(noiDung: string) {
    const kq = docDanhSach(noiDung);
    setPhan({ kq, may: null, daGhi: false });
    if (kq.loiTep || kq.loi.length > 0) return;
    batDau(async () => setPhan({ kq, may: await hanhDong(orgId, kq.rows, true), daGhi: false }));
  }
  function ghi() {
    if (!phan) return;
    const kq = phan.kq;
    batDau(async () => setPhan({ kq, may: await hanhDong(orgId, kq.rows, false), daGhi: true }));
  }

  const loiDong = new Map<number, ((c: ChuNhap) => string)[]>();
  for (const l of phan?.kq.loi ?? []) loiDong.set(l.dong, [...(loiDong.get(l.dong) ?? []), loiChu(l.code, { dong: l.dong, ma: l.ma ?? "" })]);
  for (const l of phan?.may?.data?.loi_dong ?? []) loiDong.set(l.params.dong, [...(loiDong.get(l.params.dong) ?? []), loiChu(l.code, l.params)]);
  const coLoi = loiDong.size > 0 || !!phan?.kq.loiTep || (phan?.may !== null && phan?.may !== undefined && !phan.may.ok);
  const sanSang = !!phan && !coLoi && phan.may?.ok === true && !phan.daGhi;
  const HIEN = 200;

  return (
    <div className="consent-form" style={{ maxWidth: "none" }}>
      <div className="field" style={O_RONG}>
        <label htmlFor="tep">{g((c) => c.chonTep)}</label>
        <input id="tep" type="file" accept=".csv,text/csv,text/plain" onChange={async (ev) => {
          const f = ev.target.files?.[0];
          if (f) { const s = await f.text(); setVan(s); xemTruoc(s); }
        }} />
      </div>
      <div className="field" style={O_RONG}>
        <label htmlFor="dan">{g((c) => c.dan)}</label>
        <textarea id="dan" rows={6} value={van} onChange={(ev) => setVan(ev.target.value)} placeholder={"email,ho_ten,lop,ma_hoc_sinh\nan.nguyen@truong.edu.vn,Nguyễn An,10A1,HS001"} />
        <span className="hint">{g((c) => c.danHint)}</span>
      </div>
      <NutGui type="button" className="btn btn-secondary" dang={dang} onClick={() => { if (van.trim() === "") { setThieu(true); document.getElementById("dan")?.focus(); } else xemTruoc(van); }}>{g((c) => c.xemTruoc)}</NutGui>
      <p className="field-error" role="alert">{thieu && van.trim() === "" ? g((c) => c.chuaCoGi) : ""}</p>

      {phan && (
        <div aria-live="polite" style={{ display: "grid", gap: "var(--s-sm)", width: "100%" }}>
          {phan.kq.loiTep ? (
            <div className="notice notice-err" role="alert"><p>{g(loiChu(phan.kq.loiTep, { toi_da: 5000 }))}</p></div>
          ) : (
            <>
              <p className="muted">{g((c) => `${c.cot}: ${Object.entries(phan.kq.cot).map(([k, v]) => `${v} → ${c[k === "full_name" ? "ten" : k === "class_name" ? "lop" : k === "student_code" ? "ma" : "email"]}`).join(", ")}`)}</p>
              {dang && <p><DongCho dang viec={thay(chu.dangXuLy, { n: phan.kq.rows.length })} /></p>}
              {phan.may && !phan.may.ok && loiDong.size === 0 && (
                <div className="notice notice-err" role="alert"><p>{g(loiChu(phan.may.errors[0]?.code ?? "loi_chung", phan.may.errors[0]?.params ?? {}))}</p></div>
              )}
              {loiDong.size > 0 && <div className="notice notice-err" role="alert"><p>{g((c) => thay(c.conLoi, { n: loiDong.size }))}</p></div>}
              {phan.may?.ok && phan.may.data && (
                <div className="notice notice-ok" role="status">
                  <p>{g((c) => `✓ ${thay(phan.daGhi ? c.daNhap : c.tomTat, { them: phan.may!.data!.them, sua: phan.may!.data!.cap_nhat })}`)}</p>
                </div>
              )}
              <div className="table-wrap" tabIndex={0}>
                <table>
                  <thead><tr>{(["dong", "email", "ten", "lop", "ma", "loi"] as const).map((k) => <th key={k}>{g((c) => c[k])}</th>)}</tr></thead>
                  <tbody>
                    {phan.kq.rows.slice(0, HIEN).map((r, i) => {
                      const l = loiDong.get(i + 1);
                      return (
                        <tr key={i} className={l ? "co-loi" : undefined}>
                          <td>{i + 1}</td><td>{r.email}</td><td>{r.full_name}</td><td>{r.class_name}</td><td>{r.student_code}</td>
                          <td>{l ? g((c) => l.map((x) => x(c)).join("; ")) : ""}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {phan.kq.rows.length > HIEN && <p className="muted">{g((c) => thay(c.chiHien, { n: HIEN, tong: phan.kq.rows.length }))}</p>}
              {[...loiDong.keys()].filter((d) => d > HIEN).length > 0 && (
                <ul>{[...loiDong.entries()].filter(([d]) => d > HIEN).slice(0, 50).map(([d, l]) => (<li key={d}>{g((c) => `${c.dong} ${d}: ${l.map((x) => x(c)).join("; ")}`)}</li>))}</ul>
              )}
              <NutGui type="button" className="btn btn-primary" dang={dang} disabled={!sanSang} onClick={ghi}>{g((c) => thay(c.nhap, { n: phan.kq.rows.length }))}</NutGui>
            </>
          )}
        </div>
      )}
    </div>
  );
}
