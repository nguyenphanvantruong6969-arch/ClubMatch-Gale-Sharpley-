import { getRequestConfig } from "next-intl/server";
import { isLocale } from "./config";
import { KIA } from "./giu_cho";
import { routing } from "./routing";

const chu = async (l: string) => (await import(`../../messages/${l}.json`)).default;

export default getRequestConfig(async ({ requestLocale }) => {
  const wanted = await requestLocale;
  const locale = isLocale(wanted) ? wanted : routing.defaultLocale;
  // NN2: kèm chữ của ngôn ngữ kia, để `t.giu` chừa đủ chỗ cho bản dài hơn. Chỉ máy chủ có đủ cả hai; trình duyệt chỉ nhận nhóm nó cần.
  return { locale, messages: { ...(await chu(locale)), [KIA]: await chu(locale === "vi" ? "en" : "vi") } };
});
