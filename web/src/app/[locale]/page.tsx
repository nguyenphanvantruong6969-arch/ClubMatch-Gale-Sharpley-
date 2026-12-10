import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import ProposalLines from "@/components/ProposalLines";
import ResultBlock from "@/components/ResultBlock";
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
  return (
    <>
      <section className="band" aria-labelledby="hero-h">
        <div className="wrap band-grid">
          <div className="band-copy">
            <p className="band-eyebrow">{t("hero.eyebrow")}</p>
            <h1 id="hero-h">{t("hero.title")}</h1>
            <p>{t("hero.lede")}</p>
            <p className="band-actions">
              <Link href="/demo" className="btn btn-ink">
                {t("hero.ctaDemo")}
              </Link>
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
          <div>
            <p className="eyebrow">{t("school.eyebrow")}</p>
            <h2 id="school-h">{t("school.title")}</h2>
            <p>{t("school.body")}</p>
          </div>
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

      <section className="aud aud-family" aria-labelledby="family-h">
        <div className="wrap aud-grid">
          <div>
            <p className="eyebrow">{t("family.eyebrow")}</p>
            <h2 id="family-h">{t("family.title")}</h2>
            <p>{t("family.body")}</p>
          </div>
          <ResultBlock />
        </div>
      </section>

      <section className="aud aud-judge" aria-labelledby="judge-h">
        <div className="wrap">
          <p className="eyebrow">{t("judge.eyebrow")}</p>
          <h2 id="judge-h">{t("judge.title")}</h2>
          <ul className="checks">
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
        <div className="wrap">
          <p className="eyebrow">{t("steps.eyebrow")}</p>
          <h2 id="steps-h">{t("steps.title")}</h2>
          <ol className="steps">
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

      <section className="aud aud-cta" aria-labelledby="cta-h">
        <div className="wrap cta-grid">
          <div>
            <h2 id="cta-h">{t("cta.title")}</h2>
            <p>{t("cta.body")}</p>
          </div>
          <Link href="/demo" className="btn btn-primary">
            {t("cta.button")}
          </Link>
        </div>
      </section>
    </>
  );
}
