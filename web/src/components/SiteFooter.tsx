import { useTranslations } from "@/i18n/dich";
import { Link } from "@/i18n/navigation";
import { FOOTER_COT } from "@/i18n/routes";
import CanhDoi from "./CanhDoi";
import Logo from "./Logo";
import NutCaiDatCookie from "./NutCaiDatCookie";

export default function SiteFooter() {
  const t = useTranslations();
  return (
    <footer className="site-footer">
      <div className="wrap chan">
        <div className="chan-hieu">
          <Link href="/" className="brand">
            <Logo />
            <span>{t.giu("brand.name")}</span>
          </Link>
          <p className="footer-note">{t.giu("home.hero.title")}</p>
        </div>
        <nav className="chan-cot" aria-label={t("footer.label")}>
          {FOOTER_COT.map(([cot, trang]) => (
            <div key={cot} className="chan-muc" data-cot={cot}>
              <p className="chan-ten">{t.giu(`footer.cot.${cot}`)}</p>
              <ul className="footer-links">
                {trang.map((href) => (
                  <li key={href}>
                    <Link href={href}>{t.giu(`footer.links.${href}`)}</Link>
                  </li>
                ))}
                {cot === "phapLy" && (
                  <li>
                    <NutCaiDatCookie />
                  </li>
                )}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="wrap chan-duoi">
        <p>© {new Date().getFullYear()} ClubMatch</p>
        <p>{t.giu("footer.project")}</p>
      </div>
      <CanhDoi />
    </footer>
  );
}
