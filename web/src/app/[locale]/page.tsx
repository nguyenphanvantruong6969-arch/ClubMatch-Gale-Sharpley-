import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import ChuHienTungTu from "@/components/chuyen_dong/ChuHienTungTu";
import HieuUngTroChuot from "@/components/chuyen_dong/HieuUngTroChuot";
import Spotlight from "@/components/chuyen_dong/Spotlight";
import ProposalLines from "@/components/ProposalLines";
import TinNhanKhach from "@/components/TinNhanKhach";
import ResultBlock from "@/components/ResultBlock";
import GsMoPhongLazy from "@/components/trang/GsMoPhongLazy";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import { Link } from "@/i18n/navigation";
import type { StaticPathname } from "@/i18n/routes";
import { pageMetadata } from "@/lib/seo";

const POINTS = ["p1", "p2", "p3"] as const;
const STEPS = ["s1", "s2", "s3", "s4"] as const;
const JUDGE: ReadonlyArray<readonly ["r1" | "r2" | "r3", StaticPathname]> = [
  ["r1", "/research"],
  ["r2", "/demo"],
  ["r3", "/faq"],
];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return pageMetadata(locale, "/");
}

export default function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("home");
  const tp = useTranslations("px5");
  return (
    <>
      <section className="band" aria-labelledby="hero-h">
        <Spotlight />
        <div className="wrap band-grid">
          <div className="band-copy">
            <p className="band-eyebrow text-shimmer">{t("hero.eyebrow")}</p>
            <ChuHienTungTu as="h1" id="hero-h" chu={t("hero.title")} />
            <p>{t("hero.lede")}</p>
            <p className="band-actions">
              <HieuUngTroChuot kieu="nam-cham">
                <Link href="/demo" className="btn btn-ink">
                  {t("hero.ctaDemo")}
                </Link>
              </HieuUngTroChuot>
              <Link href="/how-it-works" className="btn btn-line">
                {t("hero.ctaHow")}
              </Link>
            </p>
          </div>
          <ProposalLines />
        </div>
      </section>

      <section className="aud aud-school" aria-labelledby="school-h">
        <div className="wrap aud-grid">
          <div className="reveal">
            <p className="eyebrow">{t("school.eyebrow")}</p>
            <h2 id="school-h">{t("school.title")}</h2>
            <p>{t("school.body")}</p>
          </div>
          <dl className="ledger reveal-group">
            {POINTS.map((p) => (
              <div key={p} className="ledger-row">
                <dt>{t(`school.points.${p}.term`)}</dt>
                <dd>{t(`school.points.${p}.text`)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="aud aud-family" aria-labelledby="family-h">
        <div className="wrap aud-grid">
          <div className="reveal">
            <p className="eyebrow">{t("family.eyebrow")}</p>
            <h2 id="family-h">{t("family.title")}</h2>
            <p>{t("family.body")}</p>
          </div>
          <HieuUngTroChuot kieu="nghieng">
            <ResultBlock hieuUng />
          </HieuUngTroChuot>
        </div>
      </section>

      <section className="aud aud-judge" aria-labelledby="judge-h">
        <div className="wrap reveal">
          <p className="eyebrow">{t("judge.eyebrow")}</p>
          <h2 id="judge-h">{t("judge.title")}</h2>
          <ul className="checks reveal-group">
            {JUDGE.map(([r, href]) => (
              <li key={r} className="check-row">
                <span className="check-name">{t(`judge.rows.${r}.name`)}</span>
                <span>{t(`judge.rows.${r}.text`)}</span>
                <Link href={href}>{t(`judge.rows.${r}.link`)}</Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="aud aud-steps" aria-labelledby="steps-h">
        <div className="wrap reveal">
          <p className="eyebrow">{t("steps.eyebrow")}</p>
          <h2 id="steps-h">{t("steps.title")}</h2>
          <ol className="steps reveal-group">
            {STEPS.map((s, i) => (
              <li key={s}>
                <span className="step-num num" aria-hidden="true">
                  {i + 1}
                </span>
                <h3>{t(`steps.items.${s}.name`)}</h3>
                <p>{t(`steps.items.${s}.text`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="aud aud-sim" aria-labelledby="sim-h">
        <div className="wrap reveal">
          <p className="eyebrow">{tp("eyebrow")}</p>
          <h2 id="sim-h">{tp("title")}</h2>
          <p>{tp("lede")}</p>
          <TinNhanKhach ns={NS_TRANG.moPhong}>
            <GsMoPhongLazy />
          </TinNhanKhach>
          <p>
            <Link href="/demo">{tp("more")}</Link>
          </p>
        </div>
      </section>

      <section className="aud aud-cta" aria-labelledby="cta-h">
        <div className="wrap cta-grid reveal">
          <div>
            <h2 id="cta-h">{t("cta.title")}</h2>
            <p>{t("cta.body")}</p>
          </div>
          <Link href="/demo" className="btn btn-primary glow">
            {t("cta.button")}
          </Link>
        </div>
      </section>
    </>
  );
}
