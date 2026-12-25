import type { CSSProperties, ReactNode } from "react";
import { useTranslations } from "@/i18n/dich";
import TheoChuot from "@/components/trang/TheoChuot";
import "./LogoLon.css";
import "./MoDau.css";
import "./KhoiHinh.css";

// Vị trí tính trên khung 480 x 480, tâm (240, 240): logo đầu trang (Logo.tsx) phóng lớn.
const VI_TRI: ReadonlyArray<readonly [number, number]> = [
  [304, 60], [122, 112], [174, 52], [358, 112], [404, 240],
  [352, 368], [320, 428], [148, 428], [122, 368], [74, 240],
];
const NGUYEN_VONG = 3;

/** PX21: khối cơ bản ở bốn góc, sau nền logo. `sau`: trôi theo chuột bao xa; `tan`: tản ra đâu khi cuộn (đơn vị của khung 480). */
const KHOI: ReadonlyArray<{ sau: number; tan: readonly [number, number]; hinh: ReactNode }> = [
  { sau: 10, tan: [-14, -18], hinh: <rect className="ll-vuong" x="312" y="312" width="164" height="164" /> },
  { sau: -14, tan: [16, 26], hinh: <circle className="ll-tron" cx="50" cy="50" r="46" /> },
  { sau: 22, tan: [-10, 40], hinh: <circle className="kh-vong" cx="428" cy="58" r="30" /> },
  { sau: -20, tan: [24, -30], hinh: <path className="kh-nua" d="M8 452A44 44 0 0 1 96 452Z" /> },
  { sau: 30, tan: [30, 20], hinh: <rect className="kh-vuong-nho" x="10" y="372" width="26" height="26" /> },
  { sau: -26, tan: [-20, 30], hinh: <path className="kh-cham" d="M372 14a6 6 0 1 0 12 0a6 6 0 1 0-12 0M350 14a6 6 0 1 0 12 0a6 6 0 1 0-12 0M328 14a6 6 0 1 0 12 0a6 6 0 1 0-12 0" /> },
];

/** PX17: logo mở ra. Phiếu nguyện vọng ở giữa, mười câu lạc bộ quanh vòng tròn, một hình tròn nhỏ và một hình vuông phía sau. PX20: mở ra một lần khi vào trang (MoDau.css). */
export default function LogoLon() {
  const t = useTranslations("home.logoLon");
  const ten = t.raw("clb") as string[];
  return (
    <TheoChuot className="logo-lon" nhan={t("moTa")}>
      <svg viewBox="0 0 480 480" aria-hidden="true" focusable="false">
        {KHOI.map(({ sau, tan, hinh }, i) => (
          <g key={i} className="kh" style={{ "--tx": `${tan[0]}px`, "--ty": `${tan[1]}px` } as CSSProperties}>
            <g className="kh-chuot" style={{ "--sau": sau, "--thu": i } as CSSProperties}>{hinh}</g>
          </g>
        ))}
        <circle className="ll-nen" cx="240" cy="240" r="228" />
        {VI_TRI.map(([x, y], i) => (
          <g key={i} className={i === 0 ? "ll-tia la-chon" : "ll-tia"} style={{ "--i": i } as CSSProperties}>
            <line pathLength="1" x1="240" y1="240" x2={x} y2={y} />
            <circle cx={x} cy={y} r="10" />
          </g>
        ))}
      </svg>
      {VI_TRI.map(([x, y], i) => (
        <span key={i} className={i === 0 ? "ll-clb la-chon" : "ll-clb"} style={{ left: `${x / 4.8}%`, top: `${y / 4.8}%`, "--i": i } as CSSProperties}>{t.giuRaw(`clb.${i}`)}</span>
      ))}
      <div className="ll-phieu">
        <span>{t.giu("phieu")}</span>
        {ten.slice(0, NGUYEN_VONG).map((_, i) => <b key={i}><i>{i + 1}</i><span>{t.giuRaw(`clb.${i}`)}</span></b>)}
      </div>
    </TheoChuot>
  );
}
