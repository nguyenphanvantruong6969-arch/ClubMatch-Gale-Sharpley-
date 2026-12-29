"use client";

import { useState } from "react";
import { useTranslations } from "@/i18n/dich";
import { runDemo } from "@/lib/demo/engine";
import { dungKhung } from "@/lib/demo/khung";
import { SC, useLoi } from "./demo_chung";

/** Lần đầu tiên có một bạn đang giữ chỗ tạm phải nhường: đọc từ sự kiện của engine, không tự chọn. */
const KHUNG = dungKhung(runDemo(SC.clubs, SC.students).events, SC.clubs, SC.students);
const K = KHUNG.findIndex((k) => k.tuChoi.some((r) => r.bumped));
const NHUONG = KHUNG[K].tuChoi.find((r) => r.bumped)!;
const CLB = SC.clubs.find((c) => c.id === NHUONG.club)!;
const DANG_GIU = KHUNG[K - 1].cot[CLB.id].giu;
const MOI = KHUNG[K - 1].cot[CLB.id].xin;

/** PX12: "Bạn là câu lạc bộ". Đã đủ chỗ thì có thêm một bạn tới xin: bạn cho ai nhường? */
export default function ClbDemo() {
  const t = useTranslations("px5");
  const { ten, tenGiu, clb, so } = useLoi(SC.students);
  const [chon, setChon] = useState<string | null>(null);
  const dung = chon === NHUONG.student;
  const the = (id: string) => (
    <li key={id}>
      <button type="button" aria-pressed={id === chon} onClick={() => setChon(id)}>
        <span className="mp-ten">{tenGiu(id)}</span>
        <span className="mp-boc num">{t.ghep((_, l) => so(id, CLB.id, l))}</span>
      </button>
    </li>
  );
  return (
    <div className="mp mp-clb-demo" role="group" aria-label={t("clb.nhan")}>
      <h3>{t.ghep((t, l) => t("clb.title", { club: clb(CLB.id, l) }))}</h3>
      <p>{t.ghep((t, l) => t("clb.hoi", { n: CLB.capacity, ten: MOI.map((x) => ten(x, l)).join(", ") }))}</p>
      <div className="mp-hai">
        <div><p className="mp-phu">{t.giu("clb.giu")}</p><ul className="mp-ds">{DANG_GIU.map(the)}</ul></div>
        <div><p className="mp-phu">{t.giu("clb.moi")}</p><ul className="mp-ds">{MOI.map(the)}</ul></div>
      </div>
      <p className="mp-loi" aria-live="polite">
        {chon === null ? t.giu("clb.goiY") : t.ghep((t, l) => t(dung ? "clb.dung" : "clb.sai", { ten: ten(NHUONG.student, l), so: so(NHUONG.student, CLB.id, l), chon: ten(chon, l) }))}
      </p>
      <p className="mp-mau">{t.giu("clb.mau")}</p>
    </div>
  );
}
