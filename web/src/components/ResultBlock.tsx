import { useTranslations } from "@/i18n/dich";

/** DESIGN.md "Result Block": club, Placed chip, one-sentence reason, gold Lottery Stub. Always sample data on this site; the note is for screen readers only (Truong, 2026-12-23). */
export default function ResultBlock({ gon = false }: { gon?: boolean }) {
  const t = useTranslations("sample");
  return (
    <figure className="result-block">
      <figcaption className="visually-hidden">{t.giu("label")}</figcaption>
      <h3 className="result-club">{t.giu("club")}</h3>
      <p className="chip chip-ok">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
        {t.giu("chip")}
      </p>
      <p>{t.giu("reason")}</p>
      <p className="stub-row">
        <span className="stub">
          <span>{t.giu("stubLabel")}</span> <span className="stub-num num">{t.giu("stubNumber")}</span>
        </span>
        {!gon && <span className="stub-note">{t.giu("stubNote")}</span>}
      </p>
    </figure>
  );
}
