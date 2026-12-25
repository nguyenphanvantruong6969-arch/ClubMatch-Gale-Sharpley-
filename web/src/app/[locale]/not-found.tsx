import { useTranslations } from "@/i18n/dich";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{t.giu("title")}</h1>
        <p className="lede">{t.giu("body")}</p>
        <p>
          <Link href="/" className="link-btn">
            {t.giu("home")}
          </Link>
        </p>
      </div>
    </div>
  );
}
