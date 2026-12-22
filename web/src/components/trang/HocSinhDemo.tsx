"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { duongDi } from "@/lib/demo/duong_di";
import { runDemo, type DemoStudent } from "@/lib/demo/engine";
import { nopPhieuBan } from "@/lib/demo/phieu_ban";
import { aiNhanhThiDuoc, THU_TU } from "@/lib/demo/nhanh_tay";
import { LoTrinh, SC, useLoi } from "./demo_chung";

/** Người xem đóng vai Chi: thứ tự chọn và điểm Robot đều đổi được kết quả. */
const VAI = (SC.students.find((s) => s.name === "Chi") ?? SC.students[0]).id;

/** Giờ nộp mà vai này nộp sau cùng, để so với cách ai nhanh thì được. */
const NOP_CUOI = THU_TU.find((o) => o[o.length - 1] === VAI) ?? THU_TU[0];
const DIEM = [7, 8, 9] as const;

/** PX12, PX13: "Bạn là học sinh". Bấm câu lạc bộ theo thứ tự thích, nộp, rồi xem mình vào đâu và vì sao. Bảy bạn kia giữ nguyên và đều nộp trước. */
export default function HocSinhDemo() {
  const t = useTranslations("px5");
  const [chon, setChon] = useState<string[]>([]);
  const [diemRobot, setDiemRobot] = useState<number>(9);
  const [nop, setNop] = useState(false);
  const [nhac, setNhac] = useState(false);
  const kqRef = useRef<HTMLHeadingElement>(null);
  const dauRef = useRef<HTMLHeadingElement>(null);

  const goc = SC.students.find((s) => s.id === VAI)!;
  const diem = (club: string) => (club === "robot" ? diemRobot : null);
  const students: DemoStudent[] = SC.students.map((s) => (s.id !== VAI ? s : { ...s, name: t("hs.ban"), prefs: chon.map((club) => ({ club, score: diem(club) })) }));
  const { clb, cho } = useLoi(students);
  const chang = nop ? duongDi(SC.clubs, students, VAI) : [];
  const duoc = chang.findIndex((c) => c.tt === "duoc");

  const vao = duoc >= 0 ? chang[duoc].club : null;
  const ketQua = nop ? runDemo(SC.clubs, students).assignment : {};
  const nhanh = nop ? aiNhanhThiDuoc(SC.clubs, students, NOP_CUOI)[VAI] : null;

  const bam = (id: string) => setChon((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]));
  const doi = (x: boolean) => {
    if (x && chon.length === 0) return setNhac(true);
    setNhac(false);
    setNop(x);
    if (x) nopPhieuBan(chon.map((club) => ({ club, score: diem(club) })));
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
        <fieldset className="mp-diem">
          <legend>{t("hs.diem")}</legend>
          {DIEM.map((d) => (
            <label key={d}><input type="radio" name="mp-diem" checked={d === diemRobot} onChange={() => setDiemRobot(d)} /><span className="num">{d}</span></label>
          ))}
        </fieldset>
        <p className="mp-phu">{t("hs.cuaBan", { so: goc.lottery })}</p>
        <button type="button" className="btn btn-secondary mp-nut" aria-disabled={chon.length === 0} onClick={() => doi(true)}>{t("hs.nop")}</button>
      </div>
      <div className="mp-mat" inert={!nop} data-an={!nop || undefined}>
        <h2 ref={kqRef} tabIndex={-1}>{!nop ? " " : duoc >= 0 ? t("hs.vao", { club: clb(chang[duoc].club) }) : t("hs.chua")}</h2>
        <p className="mp-phu">{!nop ? " " : duoc >= 0 ? t("hs.nv", { n: duoc + 1 }) : t("hs.them")}</p>
        <ul className="mp-ghe">
          {vao && students.filter((s) => ketQua[s.id] === vao).map((s) => <li key={s.id} data-ban={s.id === VAI || undefined}>{s.name}</li>)}
        </ul>
        <LoTrinh students={students} id={VAI} chang={chang} khong={nop ? SC.clubs.map((c) => c.id).filter((id) => !chon.includes(id)) : []} />
        <p className="mp-nhanh">{!nop ? " " : nhanh && nhanh === vao ? t("hs.nhanhGiong", { club: clb(nhanh) }) : nhanh ? t("hs.nhanhVao", { club: clb(nhanh) }) : t("hs.nhanhHet")}</p>
        <div className="mp-hai-nut">
          <a href="#truong-h" className="btn btn-line">{t("hs.xemTruong")}</a>
          <button type="button" className="btn btn-secondary" onClick={() => doi(false)}>{t("hs.lai")}</button>
        </div>
      </div>
      <p className="mp-mau"><strong>{t("label")}</strong> {t("hs.mau")}</p>
    </div>
  );
}
