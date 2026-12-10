import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return pageMetadata(locale, "/contact");
}

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("contact");
  const m = useTranslations("meta");
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{m("/contact.title")}</h1>
        <p className="lede">{t("lede")}</p>
      </div>
      <dl className="contact-list">
        <dt>{t("emailLabel")}</dt>
        <dd>{t("email")}</dd>
      </dl>
      <p className="note">{t("note")}</p>
    </div>
  );
}
