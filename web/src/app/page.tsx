import { useTranslations } from "next-intl";
import LocaleSwitch from "@/components/LocaleSwitch";

export default function Home() {
  const t = useTranslations("home");
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-4xl font-bold">{t("title")}</h1>
      <p className="text-slate-600">{t("subtitle")}</p>
      <p className="rounded bg-amber-100 px-3 py-1 text-amber-900">{t("building")}</p>
      <LocaleSwitch />
    </main>
  );
}
