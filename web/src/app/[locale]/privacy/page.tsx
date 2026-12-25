import { getLocale } from "next-intl/server";
import ProsePage from "@/components/ProsePage";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata(locale, "/privacy");
}

export default function Page() {
  return <ProsePage ns="privacy" />;
}
