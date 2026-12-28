import { useTranslations } from "@/i18n/dich";
import DaiThe from "@/components/trang/DaiThe";
import "./ChamNay.css";

const THE = ["lyDo", "points.p2", "points.p3", "points.p1", "points.p5", "points.p4"] as const;
/** Khối hình ở góc mỗi thẻ (PX19), cùng họ khối phẳng với logo mở ra. */
const HINH = { lyDo: "phan-tu", "points.p2": "tron", "points.p3": "vuong", "points.p1": "ban-nguyet", "points.p5": "tam-giac", "points.p4": "thoi" } as const;
/** PX14: lợi ích cho nhà trường. VL3: sáu thẻ trượt ngang cùng một kiểu, lý do của kết quả đứng đầu. */
export default function LoiIch() {
  const t = useTranslations("home.loiIch");
  return (
    <DaiThe truoc={t("theTruoc")} sau={t("theSau")}>
      {THE.map((k) => (
        <li key={k} className="o" data-hinh={HINH[k]}>
          <h3>{t.giu(`${k}.term`)}</h3>
          <p>{t.giu(`${k}.text`)}</p>
        </li>
      ))}
    </DaiThe>
  );
}
