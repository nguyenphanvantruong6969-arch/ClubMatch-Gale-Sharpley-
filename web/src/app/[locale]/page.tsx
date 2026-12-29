import { useTranslations } from "@/i18n/dich";
import { getLocale } from "next-intl/server";
import TaiKhoanNav from "@/components/TaiKhoanNav";
import TinNhanKhach from "@/components/TinNhanKhach";
import LogoLon from "@/components/trang/LogoLon";
import CachDung from "@/components/trang/CachDung";
import DaiHinh from "@/components/trang/DaiHinh";
import LoiIch from "@/components/trang/LoiIch";
import HinhChuDe from "@/components/xem_truoc/HinhChuDe";
import { CaTruongLazy, HocSinhLazy, ThayCoLazy } from "@/components/trang/MoPhongLazy";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import { Link } from "@/i18n/navigation";
import type { StaticPathname } from "@/i18n/routes";
import HinhDi from "@/components/ui/HinhDi";
import type { TenHinh } from "@/lib/giao_dien/hinh_di";
import { pageMetadata } from "@/lib/seo";

const PEOPLE: ReadonlyArray<readonly ["teacher" | "student" | "parent", StaticPathname, TenHinh]> = [
  ["teacher", "/sign-in", "giaoVien"],
  ["student", "/vao", "hocSinh"],
  ["parent", "/parent", "phuHuynh"],
];

/** BT1 (V1, V2): hình chủ đề của ba câu lạc bộ trong phần thử làm học sinh, cùng bộ hình với thẻ đăng ký thật. */
const HINH = { robot: <HinhChuDe chuDe="robot" />, drama: <HinhChuDe chuDe="san_khau" />, chess: <HinhChuDe chuDe="co_vua" /> };

export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata(locale, "/");
}

/** PX14: mở đầu; lợi ích (ô lớn nhất là tính năng mạnh nhất); lối vào; đăng ký trường; phần tự thử nằm cuối cùng. */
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
              <TaiKhoanNav kieu="hero" />
              {/* BT10: học sinh là nhóm dùng đông nhất, nên lối vào bằng mã là một nút. */}
              <Link href="/vao" className="btn btn-secondary">{t.giu("hero.useCode")}</Link>
            </div>
          </div>
          <div className="hero-ways">
            <Link href="/demo">{t.giu("hero.ctaDemo")}</Link>
            <a href="#cach-dung">{t.giu("hero.cachDung")}</a>
          </div>
        </div>
        {/* VL2: sân khấu rộng hết màn hình, màu rất nhạt, dưới lời mở đầu căn giữa. */}
        <div className="hero-san">
          <LogoLon />
        </div>
      </section>

      <section className="aud dung" id="cach-dung" aria-labelledby="dung-h">
        <div className="wrap">
          <h2 id="dung-h">{t.giu("dung.title")}</h2>
          <CachDung />
        </div>
      </section>

      <section className="loi-ich" aria-labelledby="loi-h">
        <div className="wrap">
          <h2 id="loi-h" className="visually-hidden">{t.giu("loiIch.title")}</h2>
          <LoiIch />
          <DaiHinh />
        </div>
      </section>

      <section className="aud" aria-labelledby="people-h">
        <div className="wrap">
          <h2 id="people-h">{t.giu("people.title")}</h2>
          <ul className="checks">
            {PEOPLE.map(([r, href, hinh]) => (
              <li key={r} className="check-row">
                <span className="check-name co-hinh-di"><HinhDi ten={hinh} />{t.giu(`people.rows.${r}.name`)}</span>
                <span>{t.giu(`people.rows.${r}.text`)}</span>
                <Link href={href}>{t.giu(`people.rows.${r}.link`)}</Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="aud" aria-labelledby="cta-h">
        <div className="wrap cta-grid">
          <div>
            <h2 id="cta-h">{t.giu("cta.title")}</h2>
            <p>{t.giu("cta.body")}</p>
          </div>
          <Link href="/register-school" className="btn btn-secondary">{t.giu("cta.button")}</Link>
        </div>
      </section>

      <section className="aud" aria-labelledby="thu-h">
        <div className="wrap aud-grid is-demo">
          <div>
            <h2 id="thu-h">{t.giu("thu.title")}</h2>
            <p>{t.giu("thu.body")}</p>
          </div>
          <TinNhanKhach ns={NS_TRANG.moPhong}>
            <HocSinhLazy hinh={HINH} />
          </TinNhanKhach>
        </div>
      </section>

      <section className="aud" aria-labelledby="truong-h">
        <div className="wrap truong-grid">
          <h2 id="truong-h">{t.giu("truong.title")}</h2>
          <p>{t.giu("truong.body")}</p>
          <TinNhanKhach ns={NS_TRANG.moPhong}>
            <CaTruongLazy />
          </TinNhanKhach>
          <p className="row-actions">
            <Link href="/how-it-works">{t.giu("truong.how")}</Link>
            <Link href="/demo">{t.giu("truong.more")}</Link>
          </p>
        </div>
      </section>

      <section className="aud" aria-labelledby="phone-h">
        <div className="wrap aud-grid is-demo">
          <div>
            <h2 id="phone-h">{t.giu("phone.title")}</h2>
            <p>{t.giu("phone.body")}</p>
          </div>
          <TinNhanKhach ns={NS_TRANG.moPhong}>
            <ThayCoLazy />
          </TinNhanKhach>
        </div>
      </section>
    </>
  );
}
