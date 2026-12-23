import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import TaiKhoanNav from "@/components/TaiKhoanNav";
import TinNhanKhach from "@/components/TinNhanKhach";
import LogoLon from "@/components/trang/LogoLon";
import DaiHinh from "@/components/trang/DaiHinh";
import LoiIch from "@/components/trang/LoiIch";
import { CaTruongLazy, HocSinhLazy, ThayCoLazy } from "@/components/trang/MoPhongLazy";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import { Link } from "@/i18n/navigation";
import type { StaticPathname } from "@/i18n/routes";
import { pageMetadata } from "@/lib/seo";

const PEOPLE: ReadonlyArray<readonly ["teacher" | "student" | "parent", StaticPathname]> = [
  ["teacher", "/sign-in"],
  ["student", "/vao"],
  ["parent", "/parent"],
];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return pageMetadata(locale, "/");
}

/** PX14: mở đầu; lợi ích (ô lớn nhất là tính năng mạnh nhất); lối vào; đăng ký trường; phần tự thử nằm cuối cùng. */
export default function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("home");
  return (
    <>
      <section className="hero" aria-labelledby="hero-h">
        <div className="wrap hero-grid">
          <h1 id="hero-h">{t("hero.title")}</h1>
          <div className="hero-copy">
            <p className="lede">{t("hero.lede")}</p>
            <div className="hero-actions">
              <TaiKhoanNav kieu="hero" />
              <Link href="/demo" className="btn btn-secondary">{t("hero.ctaDemo")}</Link>
            </div>
          </div>
          <div className="hero-ways">
            <Link href="/vao">{t("hero.useCode")}</Link>
            <Link href="/register-school">{t("hero.register")}</Link>
            <Link href="/research">{t("hero.researchLink")}</Link>
          </div>
          <LogoLon />
        </div>
      </section>

      <section className="loi-ich" aria-labelledby="loi-h">
        <div className="wrap">
          <h2 id="loi-h" className="visually-hidden">{t("loiIch.title")}</h2>
          <LoiIch />
          <DaiHinh />
        </div>
      </section>

      <section className="aud" aria-labelledby="people-h">
        <div className="wrap">
          <h2 id="people-h">{t("people.title")}</h2>
          <ul className="checks">
            {PEOPLE.map(([r, href]) => (
              <li key={r} className="check-row">
                <span className="check-name">{t(`people.rows.${r}.name`)}</span>
                <span>{t(`people.rows.${r}.text`)}</span>
                <Link href={href}>{t(`people.rows.${r}.link`)}</Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="aud" aria-labelledby="cta-h">
        <div className="wrap cta-grid">
          <div>
            <h2 id="cta-h">{t("cta.title")}</h2>
            <p>{t("cta.body")}</p>
          </div>
          <Link href="/register-school" className="btn btn-secondary">{t("cta.button")}</Link>
        </div>
      </section>

      <section className="aud" aria-labelledby="thu-h">
        <div className="wrap aud-grid is-demo">
          <div>
            <h2 id="thu-h">{t("thu.title")}</h2>
            <p>{t("thu.body")}</p>
          </div>
          <TinNhanKhach ns={NS_TRANG.moPhong}>
            <HocSinhLazy />
          </TinNhanKhach>
        </div>
      </section>

      <section className="aud" aria-labelledby="truong-h">
        <div className="wrap truong-grid">
          <h2 id="truong-h">{t("truong.title")}</h2>
          <p>{t("truong.body")}</p>
          <TinNhanKhach ns={NS_TRANG.moPhong}>
            <CaTruongLazy />
          </TinNhanKhach>
          <p className="row-actions">
            <Link href="/how-it-works">{t("truong.how")}</Link>
            <Link href="/demo">{t("truong.more")}</Link>
          </p>
        </div>
      </section>

      <section className="aud" aria-labelledby="phone-h">
        <div className="wrap aud-grid is-demo">
          <div>
            <h2 id="phone-h">{t("phone.title")}</h2>
            <p>{t("phone.body")}</p>
          </div>
          <TinNhanKhach ns={NS_TRANG.moPhong}>
            <ThayCoLazy />
          </TinNhanKhach>
        </div>
      </section>
    </>
  );
}
