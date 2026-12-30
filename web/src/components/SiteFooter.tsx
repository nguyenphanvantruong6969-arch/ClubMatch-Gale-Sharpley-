import { useTranslations } from "@/i18n/dich";
import { Link } from "@/i18n/navigation";
import { FOOTER_COT } from "@/i18n/routes";
import CanhDoi from "./CanhDoi";
import Logo from "./Logo";
import NutCaiDatCookie from "./NutCaiDatCookie";

/** `gon` (NM16, Truong, 2026-12-30: «người dùng vào rồi thì không nên hiện cái này»): đã đăng nhập thì chỉ còn các liên kết pháp lý. */
export default function SiteFooter({ gon = false }: { gon?: boolean }) {
  const t = useTranslations();
  return (
    <footer className={gon ? "site-footer chan-gon" : "site-footer"}>
      <div className="wrap chan">
        {!gon && <div className="chan-hieu">
          <Link href="/" className="brand">
            <Logo />
            <span>{t.giu("brand.name")}</span>
          </Link>
          <p className="footer-note">{t.giu("home.hero.title")}</p>
        </div>}
        <nav className="chan-cot" aria-label={t("footer.label")}>
          {FOOTER_COT.filter(([cot]) => !gon || cot === "phapLy").map(([cot, trang]) => (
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
      {!gon && <CanhDoi />}
    </footer>
  );
}
