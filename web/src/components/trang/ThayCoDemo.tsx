"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { duongDi } from "@/lib/demo/duong_di";
import { runDemo } from "@/lib/demo/engine";
import { LoTrinh, SC, useLoi } from "./demo_chung";

const KQ = runDemo(SC.clubs, SC.students).assignment;
/** Bạn mở sẵn: không vào được nguyện vọng đầu, nên có lý do để đọc. */
const MAC_DINH = (SC.students.find((s) => s.name === "Giang") ?? SC.students[0]).id;

/** PX12: "Bàn của thầy cô". Danh sách kết quả; bấm tên một học sinh để có câu trả lời cho phụ huynh. */
export default function ThayCoDemo() {
  const t = useTranslations("px5");
  const { sv, clb } = useLoi(SC.students);
  const [chon, setChon] = useState(MAC_DINH);
  return (
    <div className="mp mp-tc" role="group" aria-label={t("tc.nhan")}>
      <ul className="mp-ds">
        {SC.students.map((s) => (
          <li key={s.id}>
            <button type="button" aria-pressed={s.id === chon} onClick={() => setChon(s.id)}>
              <span className="mp-ten">{s.name}</span>
              <span className="mp-phu">{clb(KQ[s.id]!)}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="mp-tra-loi" aria-live="polite">
        <div key={chon} className="mp-doi">
          <h3>{t("tc.hoi", { ten: sv(chon).name, club: clb(KQ[chon]!) })}</h3>
          <LoTrinh students={SC.students} id={chon} chang={duongDi(SC.clubs, SC.students, chon)} />
        </div>
      </div>
      <p className="mp-mau"><strong>{t("label")}</strong> {t("labelNote")}</p>
    </div>
  );
}
