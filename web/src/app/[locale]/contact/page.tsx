import { useTranslations } from "next-intl";
import { getLocale } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata(locale, "/contact");
}

export default function Page() {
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
