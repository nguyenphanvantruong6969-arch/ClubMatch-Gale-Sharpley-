import { useTranslations } from "@/i18n/dich";
import ResultBlock from "@/components/ResultBlock";
import DaiThe from "@/components/trang/DaiThe";
import "./ChamNay.css";

const NHO = ["p2", "p3", "p1", "p5", "p4"] as const;
/** Khối hình ở góc mỗi ô nhỏ (PX19), cùng họ khối phẳng với logo mở ra. */
const HINH = { p2: "tron", p3: "vuong", p1: "ban-nguyet", p5: "tam-giac", p4: "thoi" } as const;
/** PX14: lợi ích cho nhà trường. VL3: sáu thẻ trượt ngang, lý do của kết quả đứng đầu. */
export default function LoiIch() {
  const t = useTranslations("home.loiIch");
  return (
    <DaiThe truoc={t("theTruoc")} sau={t("theSau")}>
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
    </DaiThe>
  );
}
