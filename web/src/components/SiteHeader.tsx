import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Logo from "./Logo";
import LocaleSwitch from "./LocaleSwitch";
import MenuPopover from "./MenuPopover";
import NavLinks from "./NavLinks";
import TaiKhoanNav from "./TaiKhoanNav";

export default function SiteHeader() {
  const t = useTranslations();
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="brand">
          <Logo />
          <span>{t("brand.name")}</span>
        </Link>
        <nav className="nav-inline" aria-label={t("nav.label")}>
          <NavLinks />
        </nav>
        <div className="header-tools">
          <LocaleSwitch />
          <TaiKhoanNav kieu="dau" />
          <MenuPopover />
        </div>
      </div>
    </header>
  );
}
