import { useTranslations } from "@/i18n/dich";
import { Link } from "@/i18n/navigation";

/** Simple portal shell: title, school, account and sign-out. */
export default function PortalPlaceholder({ kind, org, email }: { kind: "student" | "staff" | "admin" | "super"; org?: string; email: string }) {
  const t = useTranslations("portal");
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{t.giu(`${kind}.title`)}</h1>
        <p className="lede">{t.giu(`${kind}.lede`)}</p>
      </div>
      <dl className="contact-list">
        {org ? (
          <>
            <dt>{t.giu("school")}</dt>
            <dd>{org}</dd>
          </>
        ) : null}
        <dt>{t.giu("account")}</dt>
        <dd>{email}</dd>
      </dl>
      <p>
        <Link href="/sign-out" className="link-btn">
          {t.giu("signOut")}
        </Link>
      </p>
    </div>
  );
}
