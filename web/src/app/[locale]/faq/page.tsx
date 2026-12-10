import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return pageMetadata(locale, "/faq");
}

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("faq");
  const m = useTranslations("meta");
  const items = t.raw("items") as Array<{ q: string; a: string }>;
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{m("/faq.title")}</h1>
        <p className="lede">{t("lede")}</p>
      </div>
      <div className="faq-list">
        {items.map((it) => (
          <details key={it.q} className="faq-item">
            <summary>{it.q}</summary>
            <p>{it.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
