import { useTranslations } from "@/i18n/dich";
import { Link } from "@/i18n/navigation";
import ChuyenCheDo from "./ChuyenCheDo";
import Logo from "./Logo";
import LocaleSwitch from "./LocaleSwitch";
import MenuPopover from "./MenuPopover";
import NavLinks from "./NavLinks";
import TaiKhoanNav from "./TaiKhoanNav";
import VetDieuHuong from "./chuyen_dong/VetDieuHuong";

export default function SiteHeader() {
  const t = useTranslations();
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="brand">
          <Logo />
          <span>{t.giu("brand.name")}</span>
        </Link>
        <nav className="nav-inline" aria-label={t("nav.label")}>
          <VetDieuHuong />
          <NavLinks />
        </nav>
        <div className="header-tools">
          <span className="cd-rong"><ChuyenCheDo /></span>
          <span className="cd-rong"><LocaleSwitch /></span>
          <TaiKhoanNav kieu="dau" />
          <MenuPopover />
        </div>
      </div>
    </header>
  );
}
