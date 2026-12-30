import { useTranslations } from "@/i18n/dich";
import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { privateMetadata } from "@/lib/seo";
import SignOutForm from "@/components/SignOutForm";
import LienKetPasskey from "@/components/passkey/LienKetPasskey";
import { passkeyBat } from "@/lib/passkey/cau_hinh";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/sign-out");
}

/** Signing out is a POST (a Server Action), never a GET link: a stray link or image cannot log anyone out. */
export default function Page() {
  const t = useTranslations("auth");
  return (
    <div className="wrap page auth-page">
      <div className="page-head">
        <h1>{t.giu("signOutTitle")}</h1>
        <p className="lede">{t.giu("signOutLede")}</p>
      </div>
      <SignOutForm />
      {passkeyBat() && <LienKetPasskey />}
      <p><Link href="/parent" className="link-btn">{t.giu("trangPhuHuynh")}</Link></p>
      <p><Link href="/sessions" className="link-btn">{t.giu("xemPhien")}</Link></p>
    </div>
  );
}
