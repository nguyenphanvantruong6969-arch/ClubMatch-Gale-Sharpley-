import { useTranslations } from "@/i18n/dich";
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
        <h1>{m.giu("/contact.title")}</h1>
        <p className="lede">{t.giu("lede")}</p>
      </div>
      <dl className="contact-list">
        <dt>{t.giu("emailLabel")}</dt>
        <dd>{t.giu("email")}</dd>
      </dl>
      <p className="note">{t.giu("note")}</p>
    </div>
  );
}
