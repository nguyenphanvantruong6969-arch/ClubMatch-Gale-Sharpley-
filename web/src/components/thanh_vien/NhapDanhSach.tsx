"use client";
import { useState, useTransition } from "react";
import DongCho from "@/components/ui/DongCho";
import NutGui from "@/components/ui/NutGui";
import { docDanhSach, type DongNhap, type KetQuaDoc } from "@/lib/thanh_vien/csv";
import type { Kq } from "@/lib/db/rest";
import type { KetQuaNhap } from "@/lib/thanh_vien/du_lieu";

/** Chữ đã dịch sẵn ở máy chủ (thành phần phía trình duyệt không tải bộ dịch). */
export interface ChuNhap {
  chonTep: string; dan: string; danHint: string; doc: string; xemTruoc: string; nhap: string; dangXuLy: string;
  cot: string; dong: string; email: string; ten: string; lop: string; ma: string; loi: string;
  tomTat: string; khongLoi: string; daNhap: string; conLoi: string; chiHien: string;
  loiMa: Record<string, string>;
}

type Phan = { kq: KetQuaDoc; may: Kq<KetQuaNhap> | null; daGhi: boolean };

/** Ô tệp và ô dán không rộng hơn khung (điện thoại) và không kéo quá một cột đọc (máy tính). */
const O_RONG = { inlineSize: "100%", maxInlineSize: "40rem", minInlineSize: 0, gridTemplateColumns: "minmax(0, 1fr)" } as const;

const thay = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

export default function NhapDanhSach({ orgId, chu, hanhDong }: {
  orgId: string; chu: ChuNhap; hanhDong: (orgId: string, rows: DongNhap[], xemTruoc: boolean) => Promise<Kq<KetQuaNhap>>;
}) {
  const [van, setVan] = useState("");
  const [phan, setPhan] = useState<Phan | null>(null);
  const [dang, batDau] = useTransition();

  const loiChu = (code: string, v: Record<string, string | number> = {}) => thay(chu.loiMa[code] ?? chu.loiMa.loi_chung ?? code, v);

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

  const loiDong = new Map<number, string[]>();
  for (const l of phan?.kq.loi ?? []) loiDong.set(l.dong, [...(loiDong.get(l.dong) ?? []), loiChu(l.code, { dong: l.dong, ma: l.ma ?? "" })]);
  for (const l of phan?.may?.data?.loi_dong ?? []) loiDong.set(l.params.dong, [...(loiDong.get(l.params.dong) ?? []), loiChu(l.code, l.params)]);
  const coLoi = loiDong.size > 0 || !!phan?.kq.loiTep || (phan?.may !== null && phan?.may !== undefined && !phan.may.ok);
  const sanSang = !!phan && !coLoi && phan.may?.ok === true && !phan.daGhi;
  const HIEN = 200;

  return (
    <div className="consent-form" style={{ maxWidth: "none" }}>
      <div className="field" style={O_RONG}>
        <label htmlFor="tep">{chu.chonTep}</label>
        <input id="tep" type="file" accept=".csv,text/csv,text/plain" onChange={async (ev) => {
          const f = ev.target.files?.[0];
          if (f) { const s = await f.text(); setVan(s); xemTruoc(s); }
        }} />
      </div>
      <div className="field" style={O_RONG}>
        <label htmlFor="dan">{chu.dan}</label>
        <textarea id="dan" rows={6} value={van} onChange={(ev) => setVan(ev.target.value)} placeholder={"email,ho_ten,lop,ma_hoc_sinh\nan.nguyen@truong.edu.vn,Nguyễn An,10A1,HS001"} />
        <span className="hint">{chu.danHint}</span>
      </div>
      <NutGui type="button" className="btn btn-secondary" dang={dang} disabled={van.trim() === ""} onClick={() => xemTruoc(van)}>{chu.xemTruoc}</NutGui>

      {phan && (
        <div aria-live="polite" style={{ display: "grid", gap: "var(--s-sm)", width: "100%" }}>
          {phan.kq.loiTep ? (
            <div className="notice notice-err" role="alert"><p>{loiChu(phan.kq.loiTep, { toi_da: 5000 })}</p></div>
          ) : (
            <>
              <p className="muted">{chu.cot}: {Object.entries(phan.kq.cot).map(([k, v]) => `${v} → ${chu[k === "full_name" ? "ten" : k === "class_name" ? "lop" : k === "student_code" ? "ma" : "email"]}`).join(", ")}</p>
              {dang && <p><DongCho dang viec={thay(chu.dangXuLy, { n: phan.kq.rows.length })} /></p>}
              {phan.may && !phan.may.ok && loiDong.size === 0 && (
                <div className="notice notice-err" role="alert"><p>{loiChu(phan.may.errors[0]?.code ?? "loi_chung", phan.may.errors[0]?.params ?? {})}</p></div>
              )}
              {loiDong.size > 0 && <div className="notice notice-err" role="alert"><p>{thay(chu.conLoi, { n: loiDong.size })}</p></div>}
              {phan.may?.ok && phan.may.data && (
                <div className="notice notice-ok" role="status">
                  <p>✓ {thay(phan.daGhi ? chu.daNhap : chu.tomTat, { them: phan.may.data.them, sua: phan.may.data.cap_nhat })}</p>
                </div>
              )}
              <div className="table-wrap">
                <table>
                  <thead><tr><th>{chu.dong}</th><th>{chu.email}</th><th>{chu.ten}</th><th>{chu.lop}</th><th>{chu.ma}</th><th>{chu.loi}</th></tr></thead>
                  <tbody>
                    {phan.kq.rows.slice(0, HIEN).map((r, i) => {
                      const l = loiDong.get(i + 1);
                      return (
                        <tr key={i} className={l ? "co-loi" : undefined}>
                          <td>{i + 1}</td><td>{r.email}</td><td>{r.full_name}</td><td>{r.class_name}</td><td>{r.student_code}</td>
                          <td>{l ? l.join("; ") : ""}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {phan.kq.rows.length > HIEN && <p className="muted">{thay(chu.chiHien, { n: HIEN, tong: phan.kq.rows.length })}</p>}
              {[...loiDong.keys()].filter((d) => d > HIEN).length > 0 && (
                <ul>{[...loiDong.entries()].filter(([d]) => d > HIEN).slice(0, 50).map(([d, l]) => (<li key={d}>{chu.dong} {d}: {l.join("; ")}</li>))}</ul>
              )}
              <NutGui type="button" className="btn btn-primary" dang={dang} disabled={!sanSang} onClick={ghi}>{thay(chu.nhap, { n: phan.kq.rows.length })}</NutGui>
            </>
          )}
        </div>
      )}
    </div>
  );
}
