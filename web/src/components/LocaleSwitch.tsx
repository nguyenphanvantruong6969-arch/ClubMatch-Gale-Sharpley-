"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { setLocale } from "@/i18n/actions";
import { LOCALES } from "@/i18n/config";

export default function LocaleSwitch() {
  const t = useTranslations("lang");
  const current = useLocale();
  const router = useRouter();

  async function choose(locale: string) {
    await setLocale(locale);
    router.refresh();
  }

  return (
    <div role="group" aria-label={t("label")} className="flex gap-2">
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => choose(l)}
          aria-pressed={current === l}
          className={`rounded border px-3 py-1 text-sm ${
            current === l ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300"
          }`}
        >
          {t(l)}
        </button>
      ))}
    </div>
  );
}
