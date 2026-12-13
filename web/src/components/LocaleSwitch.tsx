"use client";

import type { ComponentProps } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { LOCALES } from "@/i18n/config";

/** Language switch = plain links to the same page in the other language (the URL is the source of truth). */
export default function LocaleSwitch() {
  const t = useTranslations("lang");
  const current = useLocale();
  const pathname = usePathname();
  // `[org]` etc. on portal pages; the locale itself comes from the Link's `locale` prop.
  const params = Object.fromEntries(Object.entries(useParams<Record<string, string>>()).filter(([k]) => k !== "locale"));
  return (
    <div role="group" aria-label={t("label")} className="lang-switch">
      {LOCALES.map((l) => (
        <Link
          key={l}
          href={{ pathname, params } as ComponentProps<typeof Link>["href"]}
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
