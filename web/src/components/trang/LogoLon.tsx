import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";
import "./LogoLon.css";
import "./MoDau.css";

// Vị trí tính trên khung 480 x 480, tâm (240, 240): logo đầu trang (Logo.tsx) phóng lớn.
const VI_TRI: ReadonlyArray<readonly [number, number]> = [
  [304, 60], [122, 112], [174, 52], [358, 112], [404, 240],
  [352, 368], [308, 428], [160, 428], [122, 368], [74, 240],
];
const NGUYEN_VONG = 3;

/** PX17: logo mở ra. Phiếu nguyện vọng ở giữa, mười câu lạc bộ quanh vòng tròn, một hình tròn nhỏ và một hình vuông phía sau. PX20: mở ra một lần khi vào trang (MoDau.css). */
export default function LogoLon() {
  const t = useTranslations("home.logoLon");
  const ten = t.raw("clb") as string[];
  return (
    <div className="logo-lon" role="img" aria-label={t("moTa")}>
      <svg viewBox="0 0 480 480" aria-hidden="true" focusable="false">
        <rect className="ll-vuong" x="312" y="312" width="164" height="164" />
        <circle className="ll-tron" cx="50" cy="50" r="46" />
        <circle className="ll-nen" cx="240" cy="240" r="228" />
        {VI_TRI.map(([x, y], i) => (
          <g key={ten[i]} className={i === 0 ? "la-chon" : undefined} style={{ "--i": i } as CSSProperties}>
            <line pathLength="1" x1="240" y1="240" x2={x} y2={y} />
            <circle cx={x} cy={y} r="10" />
          </g>
        ))}
      </svg>
      {VI_TRI.map(([x, y], i) => (
        <span key={ten[i]} className={i === 0 ? "ll-clb la-chon" : "ll-clb"} style={{ left: `${x / 4.8}%`, top: `${y / 4.8}%`, "--i": i } as CSSProperties}>{ten[i]}</span>
      ))}
      <div className="ll-phieu">
        <span>{t("phieu")}</span>
        {ten.slice(0, NGUYEN_VONG).map((c, i) => <b key={c}><i>{i + 1}</i>{c}</b>)}
      </div>
    </div>
  );
}
