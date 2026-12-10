import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { privateMetadata } from "@/lib/seo";
import { signOut } from "./actions";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/sign-out");
}

/** Signing out is a POST (a Server Action), never a GET link: a stray link or image cannot log anyone out. */
export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("auth");
  return (
    <div className="wrap page auth-page">
      <div className="page-head">
        <h1>{t("signOutTitle")}</h1>
        <p className="lede">{t("signOutLede")}</p>
      </div>
      <form
        action={async () => {
          "use server";
          await signOut();
        }}
      >
        <button type="submit" className="btn btn-primary">
          {t("signOut")}
        </button>
      </form>
    </div>
  );
}
