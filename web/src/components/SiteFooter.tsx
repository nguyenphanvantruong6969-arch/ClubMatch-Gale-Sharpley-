import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { FOOTER_PAGES } from "@/i18n/routes";
import NutCaiDatCookie from "./NutCaiDatCookie";

export default function SiteFooter() {
  const t = useTranslations();
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div>
          <p className="eyebrow">{t("brand.name")}</p>
          <p className="footer-note">{t("footer.project")}</p>
        </div>
        <nav aria-label={t("footer.label")}>
          <ul className="footer-links">
            {FOOTER_PAGES.map((href) => (
              <li key={href}>
                <Link href={href}>{t(`footer.links.${href}`)}</Link>
              </li>
            ))}
            <li>
              <NutCaiDatCookie />
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
