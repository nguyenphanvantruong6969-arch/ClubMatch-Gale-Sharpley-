"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { duongDi } from "@/lib/demo/duong_di";
import type { DemoStudent } from "@/lib/demo/engine";
import { LoTrinh, SC, useLoi } from "./demo_chung";

/** Người xem đóng vai Chi: thứ tự chọn thật sự đổi kết quả (Robot không đủ điểm, hai câu lạc bộ kia đều có thể vào). */
const VAI = (SC.students.find((s) => s.name === "Chi") ?? SC.students[0]).id;

/** PX12: "Bạn là học sinh". Bấm câu lạc bộ theo thứ tự thích, nộp, rồi xem mình vào đâu và vì sao. Bảy bạn kia giữ nguyên. */
export default function HocSinhDemo() {
  const t = useTranslations("px5");
  const [chon, setChon] = useState<string[]>([]);
  const [nop, setNop] = useState(false);
  const [nhac, setNhac] = useState(false);
  const kqRef = useRef<HTMLHeadingElement>(null);
  const dauRef = useRef<HTMLHeadingElement>(null);

  const goc = SC.students.find((s) => s.id === VAI)!;
  const diem = (club: string) => goc.prefs.find((p) => p.club === club)?.score ?? null;
  const students: DemoStudent[] = SC.students.map((s) => (s.id !== VAI ? s : { ...s, name: t("hs.ban"), prefs: chon.map((club) => ({ club, score: diem(club) })) }));
  const { clb, cho } = useLoi(students);
  const chang = nop ? duongDi(SC.clubs, students, VAI) : [];
  const duoc = chang.findIndex((c) => c.tt === "duoc");

  const bam = (id: string) => setChon((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]));
  const doi = (x: boolean) => {
    if (x && chon.length === 0) return setNhac(true);
    setNhac(false);
    setNop(x);
    requestAnimationFrame(() => (x ? kqRef : dauRef).current?.focus({ preventScroll: true }));
  };

  return (
    <div className="mp mp-hs" role="group" aria-label={t("hs.nhan")}>
      <div className="mp-mat" inert={nop} data-an={nop || undefined}>
        <h2 ref={dauRef} tabIndex={-1}>{t("hs.title")}</h2>
        <p className="mp-phu" role="status">{t(nhac && chon.length === 0 ? "hs.trong" : "hs.huongDan")}</p>
        <ul className="mp-chon">
          {SC.clubs.map((c) => {
            const i = chon.indexOf(c.id);
            return (
              <li key={c.id}>
                <button type="button" aria-pressed={i >= 0} onClick={() => bam(c.id)}>
                  <span className="mp-so num">{i >= 0 ? i + 1 : ""}</span>
                  <span className="mp-ten">{clb(c.id)}</span>
                  <span className="mp-phu">{cho(c)}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mp-phu">{t("hs.cuaBan", { diem: diem("robot") ?? 0, so: goc.lottery })}</p>
        <button type="button" className="btn btn-secondary mp-nut" aria-disabled={chon.length === 0} onClick={() => doi(true)}>{t("hs.nop")}</button>
      </div>
      <div className="mp-mat" inert={!nop} data-an={!nop || undefined}>
        <h2 ref={kqRef} tabIndex={-1}>{!nop ? " " : duoc >= 0 ? t("hs.vao", { club: clb(chang[duoc].club) }) : t("hs.chua")}</h2>
        <p className="mp-phu">{!nop ? " " : duoc >= 0 ? t("hs.nv", { n: duoc + 1 }) : t("hs.them")}</p>
        <LoTrinh students={students} id={VAI} chang={chang} />
        <button type="button" className="btn btn-secondary mp-nut" onClick={() => doi(false)}>{t("hs.lai")}</button>
      </div>
      <p className="mp-mau"><strong>{t("label")}</strong> {t("hs.mau")}</p>
    </div>
  );
}
