import { useTranslations } from "next-intl";
import SoTruot from "./chuyen_dong/SoTruot";

/** DESIGN.md "Result Block": club, Placed chip, one-sentence reason, gold Lottery Stub. Always sample data on this site. */
/** `hieuUng`: viền sáng chạy quanh và số bốc thăm lăn (UI10, chỉ trang chủ). */
export default function ResultBlock({ hieuUng = false }: { hieuUng?: boolean }) {
  const t = useTranslations("sample");
  return (
    <figure className={hieuUng ? "result-block border-trail" : "result-block"}>
      <figcaption className="eyebrow">{t("label")}</figcaption>
      <h3 className="result-club">{t("club")}</h3>
      <p className="chip chip-ok">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
        {t("chip")}
      </p>
      <p>{t("reason")}</p>
      <p className="stub-row">
        <span className="stub">
          <span>{t("stubLabel")}</span> {hieuUng ? <SoTruot className="stub-num num" so={t("stubNumber")} /> : <span className="stub-num num">{t("stubNumber")}</span>}
        </span>
        <span className="stub-note">{t("stubNote")}</span>
      </p>
    </figure>
  );
}
