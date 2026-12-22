import { useTranslations } from "next-intl";
import ResultBlock from "@/components/ResultBlock";
import { chayTruong, haiCach, SO_CHO, taoTruong } from "@/lib/demo/ca_truong";

const NHO = ["p2", "p1", "p3", "p5", "p4"] as const;
const HANG = 2;
const COT = 24;

// Tính một lần khi dựng trang (trang tĩnh), cùng dữ liệu mô phỏng với hình cả trường ở cuối trang.
const truong = taoTruong();
const kq = chayTruong(truong);
const soSanh = haiCach(truong, kq);
const dem = truong.clubs.map((c) => Object.values(kq.assignment).filter((x) => x === c.id).length);

/** Hình tĩnh: hai mươi câu lạc bộ sau khi xếp xong, mỗi chấm một học sinh. */
function HinhTruong() {
  const t = useTranslations("px5");
  const ten = t.raw("truong.clb") as string[];
  const H = Math.ceil(SO_CHO / HANG) * 10;
  return (
    <svg className="o-hinh" viewBox={`0 0 ${ten.length * COT - 4} ${H + 52}`} preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs><pattern id="cham-hs" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="3.6" /></pattern></defs>
      {dem.map((n, i) => {
        const day = Math.floor(n / HANG) * 10;
        return (
          <g key={ten[i]} transform={`translate(${i * COT} 0)`}>
            <rect className="o-cot" width={HANG * 10} height={H} />
            <rect fill="url(#cham-hs)" y={H - day} width={HANG * 10} height={day} />
            <rect fill="url(#cham-hs)" y={H - day - 10} width={(n % HANG) * 10} height="10" />
            <text transform={`translate(14 ${H + 12}) rotate(-45)`} textAnchor="end">{ten[i]}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** PX14: lợi ích cho nhà trường, tính năng mạnh nhất ở ô lớn nhất. */
export default function LoiIch() {
  const t = useTranslations("home.loiIch");
  const p = useTranslations("px5.truong");
  return (
    <ul className="o-luoi">
      <li className="o o-chinh">
        <h3>{t("chinh.term")}</h3>
        <p>{t("chinh.text")}</p>
        <HinhTruong />
        <p className="o-so">{p.rich("xong", { b: (c) => <b>{c}</b>, doi: soSanh.nhanh.doi, khong: soSanh.clubmatch.doi })}</p>
        <p className="o-nho">{p("moPhong")} <a href="#thu-h">{t("tuThu")}</a></p>
      </li>
      <li className="o o-ly-do">
        <h3>{t("lyDo.term")}</h3>
        <p>{t("lyDo.text")}</p>
        <ResultBlock gon />
      </li>
      {NHO.map((k) => (
        <li key={k} className="o">
          <h3>{t(`points.${k}.term`)}</h3>
          <p>{t(`points.${k}.text`)}</p>
        </li>
      ))}
    </ul>
  );
}
