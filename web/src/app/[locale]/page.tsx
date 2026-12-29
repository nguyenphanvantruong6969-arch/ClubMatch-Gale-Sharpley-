import { useTranslations } from "@/i18n/dich";
import { getLocale } from "next-intl/server";
import TaiKhoanNav from "@/components/TaiKhoanNav";
import LogoLon from "@/components/trang/LogoLon";
import VaiTro from "@/components/trang/VaiTro";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata(locale, "/");
}

/** TD3 (Truong, 2026-12-29, mẫu apple.com/vn): trang đầu tối giản. Mở đầu có một nút, rồi bốn ô lớn theo vai; phần tự thử ở trang Chạy thử. */
export default function Home() {
  const t = useTranslations("home");
  return (
    <>
      <section className="hero" aria-labelledby="hero-h">
        <div className="wrap hero-grid">
          <h1 id="hero-h">{t.giu("hero.title")}</h1>
          <div className="hero-copy">
            <p className="lede">{t.giu("hero.lede")}</p>
            <div className="hero-actions">
              {/* BT10: học sinh là nhóm dùng đông nhất, nên nút duy nhất ở đây là lối vào bằng mã; đăng nhập và đăng ký ở đầu trang. */}
              <TaiKhoanNav kieu="hero" khach={<Link href="/vao" className="btn btn-primary">{t.giu("hero.useCode")}</Link>} />
            </div>
          </div>
        </div>
        {/* VL2: sân khấu rộng hết màn hình, màu rất nhạt, dưới lời mở đầu căn giữa. */}
        <div className="hero-san">
          <LogoLon />
        </div>
      </section>

      <VaiTro />
    </>
  );
}
