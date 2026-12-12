import { useTranslations } from "next-intl";

/**
 * Brand motif: a student dot proposes to three club circles. One club holds (solid line), two reject (dashed).
 * The lines draw once on load; with reduced motion they are simply there. The text alternative is the figure label.
 */
export default function ProposalLines() {
  const t = useTranslations("home.hero");
  return (
    <svg className="proposal-lines" viewBox="0 0 420 340" role="img" aria-label={t("figure")}>
      <line className="pl pl-rej" x1="70" y1="170" x2="300" y2="60" pathLength={1} />
      <line className="pl pl-held" x1="70" y1="170" x2="330" y2="180" pathLength={1} />
      <line className="pl pl-rej" x1="70" y1="170" x2="290" y2="290" pathLength={1} />
      <line className="pl-faint" x1="40" y1="70" x2="300" y2="60" />
      <line className="pl-faint" x1="40" y1="280" x2="290" y2="290" />
      <circle className="pl-student" cx="70" cy="170" r="9" />
      <circle className="pl-student pl-dim" cx="40" cy="70" r="6" />
      <circle className="pl-student pl-dim" cx="40" cy="280" r="6" />
      <circle className="pl-club" cx="300" cy="60" r="34" />
      <text x="300" y="65" textAnchor="middle">{t("clubA")}</text>
      <circle className="pl-club" cx="330" cy="180" r="42" />
      <text x="330" y="185" textAnchor="middle">{t("clubB")}</text>
      <circle className="pl-club" cx="290" cy="290" r="34" />
      <text x="290" y="295" textAnchor="middle">{t("clubC")}</text>
    </svg>
  );
}
