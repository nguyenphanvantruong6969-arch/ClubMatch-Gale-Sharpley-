import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/seo";

const MECH = ["i1", "i2", "i3", "i4"] as const;
const JUDGE = [["r1", "/how-it-works"], ["r2", "/demo"], ["r3", "/faq"]] as const;
const PROPS = ["p1", "p2", "p3", "p4", "p5"] as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return pageMetadata(locale, "/research");
}

function Placeholder({ title }: { title: string }) {
  const t = useTranslations("research");
  return (
    <section className="section placeholder" data-author-section>
      <h2>{title}</h2>
      <p className="placeholder-box">{t("placeholder")}</p>
    </section>
  );
}

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("research");
  const m = useTranslations("meta");
  const refs = t.raw("refs.items") as string[];
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{m("/research.title")}</h1>
        <p className="lede">{t("lede")}</p>
        <p className="note">{t("simNote")}</p>
      </div>

      <Placeholder title={t("question.title")} />

      <section className="section" aria-labelledby="mech-h">
        <h2 id="mech-h">{t("mechanism.title")}</h2>
        <p>{t("mechanism.intro")}</p>
        <dl className="ledger">
          {MECH.map((k) => (
            <div key={k} className="ledger-row">
              <dt>{t(`mechanism.items.${k}.name`)}</dt>
              <dd>{t(`mechanism.items.${k}.text`)}</dd>
            </div>
          ))}
        </dl>
        <p>
          <Link href="/demo">{t("demoLink")}</Link>
        </p>
      </section>

      <section className="section" aria-labelledby="prop-h">
        <h2 id="prop-h">{t("properties.title")}</h2>
        <p>{t("properties.intro")}</p>
        <ul className="plain-list">
          {PROPS.map((k) => (
            <li key={k}>{t(`properties.items.${k}`)}</li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="judge-h">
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
      </section>

      <Placeholder title={t("results.title")} />
      <Placeholder title={t("commentary.title")} />

      <section className="section" aria-labelledby="refs-h">
        <h2 id="refs-h">{t("refs.title")}</h2>
        <ol className="refs">
          {refs.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ol>
      </section>
    </div>
  );
}
