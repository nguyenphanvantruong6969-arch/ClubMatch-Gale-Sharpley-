import { useTranslations } from "@/i18n/dich";
import { getLocale } from "next-intl/server";
import { privateMetadata } from "@/lib/seo";
import SignOutForm from "@/components/SignOutForm";
import { Link } from "@/i18n/navigation";
import { passkeyBat } from "@/lib/passkey/cau_hinh";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/sign-out");
}

/** Signing out is a POST (a Server Action), never a GET link: a stray link or image cannot log anyone out. */
export default function Page() {
  const t = useTranslations("auth");
  const tp = useTranslations("passkey");
  return (
    <div className="wrap page auth-page">
      <div className="page-head">
        <h1>{t.giu("signOutTitle")}</h1>
        <p className="lede">{t.giu("signOutLede")}</p>
      </div>
      <SignOutForm />
      {passkeyBat() && <p><Link href="/passkeys" className="link-btn">{tp.giu("lienKet")}</Link></p>}
    </div>
  );
}
