"use client";
import { useState, type ReactNode } from "react";
import HinhChuDe from "./HinhChuDe";

/** BT1: ô chọn chủ đề, kèm đúng hình mà học sinh sẽ thấy. `hang`: một hàng trong danh sách nhiều câu lạc bộ (tên bên trái, ô chọn bên phải). */
export default function ChonChuDe({ id, clubId, nhan, macDinh, chuaChon, tuyChon, goiY, hang = false }: {
  id: string; clubId?: string; nhan: ReactNode; macDinh: string; chuaChon: string; tuyChon: readonly { ma: string; ten: string }[]; goiY?: ReactNode; hang?: boolean;
}) {
  const [ma, datMa] = useState(macDinh);
  return (
    <div className={hang ? "cd-hang" : "field"}>
      {clubId && <input type="hidden" name="clb" value={clubId} />}
      <label htmlFor={id}>{nhan}</label>
      <span className="cd-chon">
        <HinhChuDe chuDe={ma} />
        <select id={id} name="chu_de" value={ma} onChange={(e) => datMa(e.target.value)}>
          <option value="">{chuaChon}</option>
          {tuyChon.map((x) => <option key={x.ma} value={x.ma}>{x.ten}</option>)}
        </select>
      </span>
      {goiY && <span className="hint">{goiY}</span>}
    </div>
  );
}
