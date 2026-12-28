import { useTranslations } from "@/i18n/dich";
import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/seo";

const MECH = ["i1", "i2", "i3", "i4"] as const;
const JUDGE = [["r1", "/how-it-works"], ["r2", "/demo"], ["r3", "/faq"]] as const;
const PROPS = ["p1", "p2", "p3", "p4", "p5"] as const;

export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata(locale, "/research");
}

function Placeholder({ title }: { title: React.ReactNode }) {
  const t = useTranslations("research");
  return (
    <section className="section placeholder" data-author-section>
      <h2>{title}</h2>
      <p className="placeholder-box">{t.giu("placeholder")}</p>
    </section>
  );
}

export default function Page() {
  const t = useTranslations("research");
  const m = useTranslations("meta");
  const refs = t.raw("refs.items") as string[];
  return (
    <div className="wrap page trang-doc">
      <div className="page-head">
        <h1>{m.giu("/research.title")}</h1>
        <p className="lede">{t.giu("lede")}</p>
        <p className="note">{t.giu("simNote")}</p>
      </div>

      <Placeholder title={t.giu("question.title")} />

      <section className="section" aria-labelledby="mech-h">
        <h2 id="mech-h">{t.giu("mechanism.title")}</h2>
        <p>{t.giu("mechanism.intro")}</p>
        <dl className="ledger">
          {MECH.map((k) => (
            <div key={k} className="ledger-row">
              <dt>{t.giu(`mechanism.items.${k}.name`)}</dt>
              <dd>{t.giu(`mechanism.items.${k}.text`)}</dd>
            </div>
          ))}
        </dl>
        <p>
          <Link href="/demo">{t.giu("demoLink")}</Link>
        </p>
      </section>

      <section className="section" aria-labelledby="prop-h">
        <h2 id="prop-h">{t.giu("properties.title")}</h2>
        <p>{t.giu("properties.intro")}</p>
        <ul className="plain-list">
          {PROPS.map((k) => (
            <li key={k}>{t.giu(`properties.items.${k}`)}</li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="judge-h">
        <h2 id="judge-h">{t.giu("judge.title")}</h2>
        <ul className="checks">
          {JUDGE.map(([r, href]) => (
            <li key={r} className="check-row">
              <span className="check-name">{t.giu(`judge.rows.${r}.name`)}</span>
              <span>{t.giu(`judge.rows.${r}.text`)}</span>
              <Link href={href}>{t.giu(`judge.rows.${r}.link`)}</Link>
            </li>
          ))}
        </ul>
      </section>

      <Placeholder title={t.giu("results.title")} />
      <Placeholder title={t.giu("commentary.title")} />

      <section className="section" aria-labelledby="refs-h">
        <h2 id="refs-h">{t.giu("refs.title")}</h2>
        <ol className="refs">
          {refs.map((_, i) => (
            <li key={i}>{t.giuRaw(`refs.items.${i}`)}</li>
          ))}
        </ol>
      </section>
    </div>
  );
}
