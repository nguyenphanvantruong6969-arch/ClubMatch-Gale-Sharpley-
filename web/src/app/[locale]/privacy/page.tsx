import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import ProsePage from "@/components/ProsePage";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return pageMetadata(locale, "/privacy");
}

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return <ProsePage ns="privacy" />;
}
