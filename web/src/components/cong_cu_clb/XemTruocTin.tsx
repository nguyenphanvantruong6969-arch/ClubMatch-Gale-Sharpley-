"use client";
import { useState } from "react";
import { soanTin, type LoaiTin, type MauTin } from "@/lib/phan_bo/buoi_nghi";

/** BN1: một ô nhập và tin sẽ gửi, đổi theo lúc gõ. Không có JavaScript thì tin hiện theo giá trị ban đầu. */
export default function XemTruocTin({ mau, loai, clb, ngay, o, nhanXem }: {
  mau: MauTin; loai: LoaiTin; clb: string; ngay: string; nhanXem: string;
  o?: { id: string; name: string; nhan: string; goiY?: string; toiDa: number; macDinh?: string; batBuoc?: boolean };
}) {
  const [giaTri, dat] = useState(o?.macDinh ?? "");
  const tin = soanTin(mau, loai, { clb, ngay, giaTri: giaTri || (loai === "phong" ? mau.phongTrong : "") });
  return (
    <>
      {o && (
        <div className="field">
          <label htmlFor={o.id}>{o.nhan}</label>
          <input id={o.id} name={o.name} type="text" maxLength={o.toiDa} value={giaTri} required={o.batBuoc}
            aria-describedby={o.goiY ? `${o.id}-goi-y` : undefined} onChange={(e) => dat(e.target.value)} />
          {o.goiY && <span id={`${o.id}-goi-y`} className="hint">{o.goiY}</span>}
        </div>
      )}
      <div className="bn-tin">
        <p className="muted">{nhanXem}</p>
        <p lang="vi"><strong>{tin.tieuDe}</strong></p>
        <p lang="vi" className="giu-dong">{tin.noiDung}</p>
      </div>
    </>
  );
}
