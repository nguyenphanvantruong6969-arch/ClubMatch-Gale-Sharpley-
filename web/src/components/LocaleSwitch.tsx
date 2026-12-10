"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { LOCALES } from "@/i18n/config";

/** Language switch = plain links to the same page in the other language (the URL is the source of truth). */
export default function LocaleSwitch() {
  const t = useTranslations("lang");
  const current = useLocale();
  const pathname = usePathname();
  return (
    <div role="group" aria-label={t("label")} className="lang-switch">
      {LOCALES.map((l) => (
        <Link
          key={l}
          href={pathname}
          locale={l}
          lang={l}
          hrefLang={l}
          aria-current={current === l ? "true" : undefined}
          aria-label={t(l)}
        >
          {l.toUpperCase()}
        </Link>
      ))}
    </div>
  );
}
