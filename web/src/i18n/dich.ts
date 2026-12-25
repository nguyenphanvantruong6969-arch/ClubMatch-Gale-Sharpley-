import { useMemo } from "react";
import { useLocale, useMessages, useTranslations as goc } from "next-intl";
import { KIA, coGiu } from "./giu_cho";

/** `useTranslations` của next-intl, thêm `t.giu(...)`: chữ chừa sẵn chỗ cho ngôn ngữ kia (xem giu_cho.ts). Dùng bản này thay cho bản gốc. */
export function useTranslations(ns?: string) {
  const t = goc(ns);
  const kia = goc(KIA in (useMessages() ?? {}) ? [KIA, ns].filter(Boolean).join(".") : ns);
  const l = useLocale();
  return useMemo(() => coGiu(t, kia, l), [t, kia, l]);
}
