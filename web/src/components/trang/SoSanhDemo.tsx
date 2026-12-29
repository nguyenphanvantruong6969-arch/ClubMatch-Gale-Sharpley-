"use client";

import { useState } from "react";
import { useTranslations } from "@/i18n/dich";
import { runDemo } from "@/lib/demo/engine";
import { aiNhanhThiDuoc, THU_TU } from "@/lib/demo/nhanh_tay";
import { SC, useLoi } from "./demo_chung";

const cachNhanh = (n: number) => aiNhanhThiDuoc(SC.clubs, SC.students, THU_TU[n % THU_TU.length]);
/** Chạy thuật toán thật với học sinh xếp theo đúng thứ tự nộp đó, để thấy giờ nộp không làm đổi gì. */
const cachClubMatch = (n: number) => runDemo(SC.clubs, THU_TU[n % THU_TU.length].map((id) => SC.students.find((s) => s.id === id)!)).assignment;

/** PX12: cùng tám bạn, cùng nguyện vọng; bên trái ai nộp trước lấy chỗ trước, bên phải ClubMatch xếp. Bấm để đổi giờ nộp. */
export default function SoSanhDemo() {
  const t = useTranslations("px5");
  const { ten, tenGiu, clbGiu, ds } = useLoi(SC.students);
  const [lan, setLan] = useState(0);

  const soDoi = (f: (n: number) => Record<string, string | null>) => { const a = f(lan); const b = f(lan - 1); return SC.students.filter((s) => a[s.id] !== b[s.id]).length; };
  const bang = (kieu: "nhanh" | "clubmatch", f: (n: number) => Record<string, string | null>) => {
    const nay = f(lan);
    const truoc = lan === 0 ? nay : f(lan - 1);
    const doi = SC.students.filter((s) => nay[s.id] !== truoc[s.id]).length;
    return (
      <div className="mp-bang" data-kieu={kieu}>
        <h3>{t.giu(`ss.${kieu}`)}</h3>
        <p className="mp-phu">{lan === 0 ? t.giu(`ss.dau.${kieu}`) : t.giu("ss.doi", { n: doi })}</p>
        <dl>
          {SC.clubs.map((c) => (
            <div key={c.id}>
              <dt>{clbGiu(c.id)}</dt>
              <dd>
                {SC.students.filter((s) => nay[s.id] === c.id).map((s) => (
                  <span key={s.id} data-doi={nay[s.id] !== truoc[s.id] || undefined}>{tenGiu(s.id)}</span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    );
  };

  return (
    <div className="mp mp-ss" role="group" aria-label={t("ss.nhan")}>
      <div className="mp-gio">
        <div>
          <h3>{t.giu("ss.thuTu")}</h3>
          <ol>{THU_TU[lan % THU_TU.length].map((id) => <li key={id}>{tenGiu(id)}</li>)}</ol>
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => setLan(lan + 1)}>{t.giu("ss.nut")}</button>
      </div>
      {bang("nhanh", cachNhanh)}
      {bang("clubmatch", cachClubMatch)}
      <p className="visually-hidden" role="status">
        {lan > 0 && t.ghep((t, l) => t("ss.doc", { ds: ds(THU_TU[lan % THU_TU.length].map((id) => ten(id, l)), l), n: soDoi(cachNhanh), m: soDoi(cachClubMatch) }))}
      </p>
      <p className="mp-mau">{t.giu("ss.mau")}</p>
    </div>
  );
}
