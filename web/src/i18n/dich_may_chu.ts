import { getLocale, getTranslations as goc } from "next-intl/server";
import { KIA, coGiu } from "./giu_cho";

type Chon = string | { locale?: string; namespace?: string };

/** `getTranslations` của next-intl, thêm `t.giu(...)`: chữ chừa sẵn chỗ cho ngôn ngữ kia (xem giu_cho.ts). Dùng bản này trong trang và thành phần máy chủ. */
export async function getTranslations(chon: Chon = {}) {
  const { namespace, ...con } = typeof chon === "string" ? { namespace: chon } : chon;
  const [t, kia] = await Promise.all([goc({ ...con, namespace } as never), goc({ ...con, namespace: [KIA, namespace].filter(Boolean).join(".") } as never)]);
  return coGiu(t, kia, con.locale ?? (await getLocale()));
}
