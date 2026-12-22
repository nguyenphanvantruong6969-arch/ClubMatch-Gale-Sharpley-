import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import TaiKhoanNav from "@/components/TaiKhoanNav";
import TinNhanKhach from "@/components/TinNhanKhach";
import { CaTruongLazy, HocSinhLazy, SoSanhLazy, ThayCoLazy } from "@/components/trang/MoPhongLazy";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import { Link } from "@/i18n/navigation";
import type { StaticPathname } from "@/i18n/routes";
import { pageMetadata } from "@/lib/seo";

const POINTS = ["p1", "p2", "p3", "p4", "p5"] as const;
const PEOPLE: ReadonlyArray<readonly ["teacher" | "student" | "parent", StaticPathname]> = [
  ["teacher", "/sign-in"],
  ["student", "/vao"],
  ["parent", "/parent"],
];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return pageMetadata(locale, "/");
}

/** PX12: cạnh tiêu đề là phiếu để người xem tự nộp; rồi so với cách ai nhanh thì được; rồi bàn của thầy cô; câu hỏi thường gặp; lối vào. */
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
            <div className="hero-ways">
              <p>{t("hero.haveCode")} <Link href="/vao">{t("hero.useCode")}</Link></p>
              <p>{t("hero.newSchool")} <Link href="/register-school">{t("hero.register")}</Link></p>
            </div>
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
        </div>
      </section>

      <section className="aud" aria-labelledby="sim-h">
        <div className="wrap aud-grid is-demo">
          <div>
            <h2 id="sim-h">{t("sim.title")}</h2>
            <p>{t("sim.body")}</p>
            <p className="row-actions">
              <Link href="/how-it-works">{t("sim.how")}</Link>
              <Link href="/demo">{t("sim.more")}</Link>
            </p>
          </div>
          <TinNhanKhach ns={NS_TRANG.moPhong}>
            <SoSanhLazy />
          </TinNhanKhach>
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

      <section className="aud" aria-labelledby="school-h">
        <div className="wrap hoi-grid">
          <h2 id="school-h">{t("school.title")}</h2>
          <dl className="ledger">
            {POINTS.map((p) => (
              <div key={p} className="ledger-row">
                <dt>{t(`school.points.${p}.term`)}</dt>
                <dd>{t(`school.points.${p}.text`)}</dd>
              </div>
            ))}
          </dl>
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

      <section className="aud" aria-labelledby="ai-h">
        <div className="wrap cta-grid">
          <div>
            <h2 id="ai-h">{t("ai.title")}</h2>
            <p>{t("ai.body")}</p>
          </div>
          <Link href="/research">{t("ai.link")}</Link>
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
    </>
  );
}
