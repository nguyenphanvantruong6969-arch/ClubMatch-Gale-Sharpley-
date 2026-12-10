import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import DemoClient from "@/components/demo/DemoClient";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return pageMetadata(locale, "/demo");
}

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("demo");
  const m = useTranslations("meta");
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{m("/demo.title")}</h1>
        <p className="lede">{t("lede")}</p>
      </div>
      <DemoClient />
    </div>
  );
}
