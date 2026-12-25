import type { CSSProperties } from "react";
import { useTranslations } from "@/i18n/dich";
import ResultBlock from "@/components/ResultBlock";
import ChuHinh from "@/components/ChuHinh";
import LuoiCham from "@/components/trang/LuoiCham";
import { chayTruong, SO_CHO, taoTruong } from "@/lib/demo/ca_truong";
import "./ChamNay.css";

const NHO = ["p2", "p3", "p1", "p5", "p4"] as const;
/** Khối hình ở góc mỗi ô nhỏ (PX19), cùng họ khối phẳng với logo mở ra. */
const HINH = { p2: "tron", p3: "vuong", p1: "ban-nguyet", p5: "tam-giac", p4: "thoi" } as const;
const HANG = 2;
const COT = 24;

// Tính một lần khi dựng trang (trang tĩnh), cùng dữ liệu mô phỏng với hình cả trường ở cuối trang.
const truong = taoTruong();
const kq = chayTruong(truong);
const dem = truong.clubs.map((c) => Object.values(kq.assignment).filter((x) => x === c.id).length);

/** Hình tĩnh: hai mươi câu lạc bộ sau khi xếp xong, mỗi chấm một học sinh. */
function HinhTruong() {
  const t = useTranslations("px5");
  const ten = (l: string) => t.o(l).raw("truong.clb") as string[];
  const H = Math.ceil(SO_CHO / HANG) * 10;
  return (
    <svg className="o-hinh" viewBox={`0 0 ${dem.length * COT - 4} ${H + 52}`} preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs><pattern id="cham-hs" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="3.6" /></pattern></defs>
      {dem.map((n, i) => {
        const day = Math.floor(n / HANG) * 10;
        return (
          <g key={i} transform={`translate(${i * COT} 0)`}>
            <rect className="o-cot" width={HANG * 10} height={H} />
            <g className="o-nay" style={{ "--i": i } as CSSProperties}>
              <rect fill="url(#cham-hs)" y={H - day} width={HANG * 10} height={day} />
              <rect fill="url(#cham-hs)" y={H - day - 10} width={(n % HANG) * 10} height="10" />
            </g>
            <ChuHinh transform={`translate(14 ${H + 12}) rotate(-45)`} textAnchor="end" f={(l) => ten(l)[i]} />
          </g>
        );
      })}
    </svg>
  );
}

/** PX14: lợi ích cho nhà trường, tính năng mạnh nhất ở ô lớn nhất. */
export default function LoiIch() {
  const t = useTranslations("home.loiIch");
  return (
    <LuoiCham className="o-luoi">
      <li className="o o-chinh">
        <h3>{t.giu("chinh.term")}</h3>
        <HinhTruong />
        <p className="o-so">{t.giu("chinh.text", { b: (c) => <b>{c}</b>, br: () => <br /> })}</p>
        <p className="o-nho"><a href="#thu-h">{t.giu("tuThu")}</a></p>
      </li>
      <li className="o o-ly-do">
        <h3>{t.giu("lyDo.term")}</h3>
        <ResultBlock gon />
      </li>
      {NHO.map((k) => (
        <li key={k} className="o" data-hinh={HINH[k]}>
          <h3>{t.giu(`points.${k}.term`)}</h3>
          <p>{t.giu(`points.${k}.text`)}</p>
        </li>
      ))}
    </LuoiCham>
  );
}
