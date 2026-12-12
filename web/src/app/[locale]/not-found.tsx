import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{t("title")}</h1>
        <p className="lede">{t("body")}</p>
        <p>
          <Link href="/" className="btn btn-secondary">
            {t("home")}
          </Link>
        </p>
      </div>
    </div>
  );
}
