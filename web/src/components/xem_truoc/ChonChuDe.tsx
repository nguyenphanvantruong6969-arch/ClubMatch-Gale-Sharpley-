"use client";
import { useState, type ReactNode } from "react";
import HinhChuDe from "./HinhChuDe";

/**
 * BT1: ô chọn chủ đề, kèm đúng hình mà học sinh sẽ thấy.
 * BT17: `the` = một thẻ cho mỗi câu lạc bộ: hình đứng cùng tên câu lạc bộ (hình là của câu lạc bộ), ô chọn nằm dưới.
 * Tên câu lạc bộ được cả bề ngang còn lại của thẻ, nên chữ «Chưa lưu» đứng dưới ô chọn chứ không đứng cạnh tên.
 * Đang hiện khác bản đã lưu (kể cả chủ đề gợi ý theo tên) thì ghi «Chưa lưu»; chỗ của chữ đó chừa sẵn nên không gì dời.
 */
export default function ChonChuDe({ id, clubId, nhan, macDinh, daLuu, chuaLuu, chuaChon, tuyChon, the = false }: {
  id: string; clubId?: string; nhan: ReactNode; macDinh: string; daLuu: string; chuaLuu: ReactNode; chuaChon: string; tuyChon: readonly { ma: string; ten: string }[]; the?: boolean;
}) {
  const [ma, datMa] = useState(macDinh);
  const moi = ma !== daLuu;
  const dau = <span id={`${id}-moi`} className={moi ? "chip" : "chip cd-an"}>{chuaLuu}</span>;
  const o = (
    <select id={id} name="chu_de" value={ma} onChange={(e) => datMa(e.target.value)} aria-describedby={moi ? `${id}-moi` : undefined}>
      <option value="">{chuaChon}</option>
      {tuyChon.map((x) => <option key={x.ma} value={x.ma}>{x.ten}</option>)}
    </select>
  );
  if (the) {
    return (
      <div className="cd-the">
        {clubId && <input type="hidden" name="clb" value={clubId} />}
        <div className="cd-dau"><HinhChuDe chuDe={ma} /><label htmlFor={id}>{nhan}</label></div>
        {o}
        {dau}
      </div>
    );
  }
  return (
    <div className="field">
      {clubId && <input type="hidden" name="clb" value={clubId} />}
      <div className="cd-dau"><label htmlFor={id}>{nhan}</label>{dau}</div>
      <span className="cd-chon"><HinhChuDe chuDe={ma} />{o}</span>
    </div>
  );
}
