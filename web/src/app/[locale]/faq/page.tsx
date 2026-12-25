import { useTranslations } from "next-intl";
import { getLocale } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata(locale, "/faq");
}

export default function Page() {
  const t = useTranslations("faq");
  const m = useTranslations("meta");
  const groups = t.raw("groups") as Array<{ title: string; items: Array<{ q: string; a: string }> }>;
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{m("/faq.title")}</h1>
        <p className="lede">{t("lede")}</p>
      </div>
      {groups.map((g, i) => (
        <section key={i} className="faq-group" aria-labelledby={`faq-g${i}`}>
          <h2 id={`faq-g${i}`}>{g.title}</h2>
          <div className="faq-list">
            {g.items.map((it, k) => (
              <details key={k} className="faq-item">
                <summary>{it.q}</summary>
                <p>{it.a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
