import { useTranslations } from "@/i18n/dich";
import ChuyenCheDo from "./ChuyenCheDo";
import Logo from "./Logo";
import ThuongHieu from "./ThuongHieu";
import { passkeyBat } from "@/lib/passkey/cau_hinh";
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
        <ThuongHieu>
          <Logo />
          <span>{t.giu("brand.name")}</span>
        </ThuongHieu>
        <nav className="nav-inline" aria-label={t("nav.label")}>
          <VetDieuHuong />
          <NavLinks />
        </nav>
        <div className="header-tools">
          <span className="cd-rong"><ChuyenCheDo /></span>
          <span className="cd-rong"><LocaleSwitch /></span>
          <TaiKhoanNav kieu="dau" />
          <MenuPopover passkey={passkeyBat()} />
        </div>
      </div>
    </header>
  );
}
