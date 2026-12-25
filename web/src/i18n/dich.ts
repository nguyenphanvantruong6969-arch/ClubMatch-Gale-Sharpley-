import { useMemo } from "react";
import { useLocale, useMessages, useTranslations as goc } from "next-intl";
import { banDichKia, coGiu } from "./giu_cho";

/** `useTranslations` của next-intl, thêm `t.giu(...)`: chữ chừa sẵn chỗ cho ngôn ngữ kia (xem giu_cho.ts). Dùng bản này thay cho bản gốc. */
export function useTranslations(ns?: string) {
  const t = goc(ns), tin = useMessages(), l = useLocale();
  return useMemo(() => coGiu(t, banDichKia(tin, l, ns), l), [t, tin, l, ns]);
}
