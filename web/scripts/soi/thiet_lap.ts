/** `setupFiles` của vitest.config.ts: mọi mock để dựng một trang thật ngoài Next. Cảnh chỉ cần `datRest` và `ve`. */
import { createElement, type ReactNode } from "react";
import { createTranslator } from "next-intl";
import { vi } from "vitest";
import { boTinNhan as bo, kho } from "./gia";

vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({
  getLocale: async () => kho().lang,
  getMessages: async (o?: { locale?: string }) => bo(o?.locale ?? kho().lang),
  getTranslations: async (o?: string | { locale?: string; namespace?: string }) => {
    const { locale = kho().lang, namespace } = typeof o === "string" ? { namespace: o } : (o ?? {});
    return createTranslator({ locale, messages: bo(locale) as never, namespace: namespace as never, timeZone: "Asia/Ho_Chi_Minh" });
  },
}));
vi.mock("@/lib/auth/phien", () => ({ layPhien: async () => ({ rest: kho().rest, uid: "u", token: "t" }) }));
vi.mock("@/lib/auth/vua_dang_nhap", () => ({ chanPhienCu: async () => null }));
vi.mock("@/lib/dong_y/chan", () => ({ chanChuaDongY: async () => {} }));
vi.mock("@/lib/auth/guard", () => ({ requirePortal: async () => {} }));
vi.mock("@/lib/auth/session", () => ({ currentUser: async () => null }));

const dinhTuyen = () => ({ push() {}, replace() {}, refresh() {}, back() {}, prefetch() {} });
/** Trang tự chuyển hướng hay báo không tìm thấy thì cảnh sai: dừng và nói rõ. */
const dung = (cai: string) => (den?: unknown) => {
  throw new Error(`[soi] trang gọi ${cai}(${den ? JSON.stringify(den) : ""}); kiểm lại dữ liệu giả`);
};
vi.mock("next/navigation", () => ({
  redirect: dung("redirect"), permanentRedirect: dung("permanentRedirect"), notFound: dung("notFound"),
  usePathname: () => kho().duong, useRouter: dinhTuyen, useSearchParams: () => new URLSearchParams(), useParams: () => ({ locale: kho().lang, org: kho().duong.split("/")[2] ?? "", term: /hoc-ky\/([^/]+)/.exec(kho().duong)?.[1] ?? "" }),
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined, getAll: () => [], has: () => false }),
  headers: async () => new Headers(),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: (p: { locale?: string }) => createElement("a", { ...p, locale: undefined }),
  redirect: dung("redirect"), usePathname: () => kho().duong, useRouter: dinhTuyen, getPathname: () => kho().duong,
}));
vi.mock("@/components/TinNhanKhach", async () => {
  const { NextIntlClientProvider } = await import("next-intl");
  return {
    default: ({ children }: { children: ReactNode }) =>
      // eslint-disable-next-line react/no-children-prop -- tệp .ts: kiểu bắt `children` nằm trong props
      createElement(NextIntlClientProvider, { locale: kho().lang, timeZone: "Asia/Ho_Chi_Minh", messages: bo(kho().lang) as never, children }),
  };
});
