"use client";

import { useState, type ReactNode } from "react";

/** Một lớp, đã dịch ở máy chủ. */
export interface HangLop { khoa: string; pt: number; chu: string; ten: ReactNode; nop: ReactNode }

/**
 * NM3: tỉ lệ nộp phiếu theo lớp. Bấm tên cột "Tỉ lệ" để đảo thứ tự của MỌI lớp, kể cả các lớp đang gấp.
 * Máy chủ gửi sẵn lớp chậm nhất ở trên, nên chưa có JavaScript thì bảng vẫn đúng thứ tự.
 */
export default function BangLop({ ds, hien, chuThich, cot, them }: {
  ds: HangLop[]; hien: number; chuThich: ReactNode; cot: Record<"lop" | "nop" | "pt", ReactNode>; them: ReactNode;
}) {
  const [giam, datGiam] = useState(false);
  // Cùng tỉ lệ thì giữ thứ tự máy chủ (theo tên lớp) ở cả hai chiều.
  const xep = giam ? [...ds].sort((a, b) => b.pt - a.pt) : ds;
  const bang = (hang: HangLop[], dau: boolean) => (
    <table className="progress-table">
      <caption className="visually-hidden">{chuThich}</caption>
      <thead className={dau ? undefined : "visually-hidden"}><tr>
        <th scope="col">{cot.lop}</th><th scope="col" className="cot-so">{cot.nop}</th>
        <th scope="col" className="cot-so" aria-sort={giam ? "descending" : "ascending"}>
          {dau ? (
            <button type="button" className="nut-xep" onClick={() => datGiam(!giam)}>
              {cot.pt}<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d={giam ? "M8 3v10M4 9l4 4 4-4" : "M8 13V3M4 7l4-4 4 4"} fill="none" stroke="currentColor" strokeWidth="1.75" /></svg>
            </button>
          ) : cot.pt}
        </th>
      </tr></thead>
      <tbody>
        {hang.map((l) => (
          <tr key={l.khoa}>
            <th scope="row">{l.ten}</th>
            <td className="cot-so">{l.nop}</td>
            <td className="cot-so"><span className="lop-tl"><span className="seat-bar" aria-hidden="true"><span className="seat-fill" style={{ width: `${l.pt}%` }} /></span><span>{l.chu}</span></span></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  return (
    <div className="bang-nop">
      {bang(xep.slice(0, hien), true)}
      {xep.length > hien && <details className="gy-mo"><summary>{them}</summary>{bang(xep.slice(hien), false)}</details>}
    </div>
  );
}
