import { setRequestLocale } from "next-intl/server";
import PortalPlaceholder from "@/components/PortalPlaceholder";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { privateMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/super");
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await requirePortal(locale as Locale, "/super");
  return <PortalPlaceholder kind="super" email={user.email} />;
}
