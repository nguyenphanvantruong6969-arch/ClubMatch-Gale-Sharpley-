import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

/** Simple portal shell: title, school, account and sign-out. */
export default function PortalPlaceholder({ kind, org, email }: { kind: "student" | "staff" | "admin" | "super"; org?: string; email: string }) {
  const t = useTranslations("portal");
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{t(`${kind}.title`)}</h1>
        <p className="lede">{t(`${kind}.lede`)}</p>
      </div>
      <dl className="contact-list">
        {org ? (
          <>
            <dt>{t("school")}</dt>
            <dd>{org}</dd>
          </>
        ) : null}
        <dt>{t("account")}</dt>
        <dd>{email}</dd>
      </dl>
      <p>
        <Link href="/sign-out" className="btn btn-secondary">
          {t("signOut")}
        </Link>
      </p>
    </div>
  );
}
