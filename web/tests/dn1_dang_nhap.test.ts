import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";

// DN1 (Truong, 2026-12-26): nhiá"u cÃ¡ch Ä‘Äƒng nháº­p. Microsoft máº·c Ä‘á"‹nh Táº®T.
const may = vi.hoisted(() => ({ neonAuth: vi.fn(), social: vi.fn(), redirect: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/neon", () => ({ neonAuth: may.neonAuth, neonAuthEnv: () => null }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", async (goc) => ({ ...(await goc()), redirect: may.redirect }));
vi.mock("@/components/TurnstileWidget", () => ({ default: () => null }));

import vi_ from "../messages/vi.json";
import en from "../messages/en.json";
import SignInForm from "../src/components/SignInForm";
import { signInWithGoogle, signInWithMicrosoft } from "../src/app/[locale]/sign-in/actions";
import { GET as callback } from "../src/app/api/auth/callback/route";
import { nhaDangBat } from "../src/lib/auth/nha_cung_cap";
import { COOKIE_GAN_LOI, COOKIE_GOI_Y_GAN } from "../src/lib/ma_ca_nhan/cookie";

beforeEach(() => {
  vi.unstubAllEnvs();
  may.social.mockReset().mockResolvedValue({ data: { url: "https://login.microsoftonline.com/x" }, error: null });
  may.neonAuth.mockReset().mockReturnValue({ signIn: { social: may.social } });
  may.redirect.mockReset();
});

const fd = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

describe("DN1: cá" báº­t Microsoft", () => {
  it("máº·c Ä‘á"‹nh táº¯t; chá"‰ giÃ¡ trá"‹ ""1"" má"›i báº­t", () => {
    for (const env of [{}, { AUTH_MICROSOFT_BAT: "" }, { AUTH_MICROSOFT_BAT: "0" }, { AUTH_MICROSOFT_BAT: "false" }]) {
      expect(nhaDangBat(env)).toEqual(["google"]);
    }
    expect(nhaDangBat({ AUTH_MICROSOFT_BAT: "1" })).toEqual(["google", "microsoft"]);
  });

  it("Ä‘ang táº¯t thÃ¬ gá"i tháº³ng server action cÅ©ng khÃ´ng tá"›i Neon Auth", async () => {
    const r = await signInWithMicrosoft(null, fd({}));
    expect(r.ok).toBe(false);
    expect(may.social).not.toHaveBeenCalled();
    expect(may.redirect).not.toHaveBeenCalled();
  });

  it("Ä‘ang báº­t: tÃªn nhÃ  cung cáº¥p do mÃ¡y chá"§ Ä‘áº·t, Ä‘á"‹a chá"‰ quay vá" dá"±ng tá"" gá"‘c cá"§a ta", async () => {
    vi.stubEnv("AUTH_MICROSOFT_BAT", "1");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://clubmatch.example");
    await signInWithMicrosoft(null, fd({ provider: "github", next: "https://evil.example", callbackURL: "https://evil.example" }));
    const cb = "https://clubmatch.example/api/auth/callback?next=%2F";
    expect(may.social).toHaveBeenCalledWith({ provider: "microsoft", callbackURL: cb, errorCallbackURL: cb, disableRedirect: true });
    expect(may.redirect).toHaveBeenCalledWith("https://login.microsoftonline.com/x");
    may.social.mockClear();
    await signInWithGoogle(null, fd({ provider: "microsoft" }));
    expect(may.social.mock.calls[0][0].provider).toBe("google");
  });
});

describe("DN1: trang Ä‘Äƒng nháº­p", () => {
  const dung = (m: object, locale: string, coMicrosoft: boolean, loi: "chung" | "khac_cach" | null = null) =>
    renderToStaticMarkup(
      h(NextIntlClientProvider, { locale, messages: m, timeZone: "Asia/Ho_Chi_Minh" } as never,
        h(SignInForm, { next: "/sign-in", siteKey: null, loi, coMicrosoft })),
    );

  it("táº¯t: chá"‰ Google vÃ  email; báº­t: thÃªm Microsoft ngay dÆ°á"›i Google, logo bá"‘n mÃ u", () => {
    const tat = dung(vi_, "vi", false);
    expect(tat).toContain("Tiáº¿p tá"¥c vá"›i Google");
    expect(tat).not.toContain("Microsoft");
    const bat = dung(vi_, "vi", true);
    expect(bat).toContain("Tiáº¿p tá"¥c vá"›i Microsoft");
    expect(bat.indexOf("Tiáº¿p tá"¥c vá"›i Google")).toBeLessThan(bat.indexOf("Tiáº¿p tá"¥c vá"›i Microsoft"));
    for (const mau of ["#F25022", "#7FBA00", "#00A4EF", "#FFB900"]) expect(bat).toContain(mau);
    expect(dung(en, "en", true)).toContain("Continue with Microsoft");
    // Má"™t Ä‘iá"ƒm nháº¥n: chá"‰ nÃºt gá"­i mÃ£ tÃ´ Ä‘áº§y.
    expect(bat.match(/btn-primary/g)).toHaveLength(1);
  });

  it("email Ä‘Ã£ dÃ¹ng cÃ¡ch khÃ¡c: chá"‰ báº£o dÃ¹ng láº¡i cÃ¡ch cÅ©, khÃ´ng nÃ³i gÃ¬ thÃªm", () => {
    for (const [m, l] of [[vi_, "vi"], [en, "en"]] as const) {
      const cau = m.errors.auth.account_not_linked;
      expect(dung(m, l, true, "khac_cach")).toContain(cau);
      expect(cau).not.toMatch(/google|microsoft|email|tá"“n táº¡i|exists/i);
    }
  });

  it("chá"¯ giá"›i thiá"‡u nháº¯c Microsoft chá"‰ khi báº­t; trang mÃ£ dáº"n vá" trang Ä‘Äƒng nháº­p", () => {
    for (const m of [vi_, en]) {
      expect(m.auth.lede).not.toContain("Microsoft");
      expect(m.auth.ledeMicrosoft).toContain("Microsoft");
    }
    expect(readFileSync("src/app/[locale]/vao/page.tsx", "utf8")).toContain('href="/sign-in"');
    expect(readFileSync("src/app/[locale]/sign-in/page.tsx", "utf8")).toContain('href="/vao"');
  });
});

describe("DN1: quay vá" tá"" nhÃ  cung cáº¥p kÃ¨m lá"—i", () => {
  const phien = (session: unknown) => ({
    middleware: () => async () => NextResponse.next(),
    getSession: async () => ({ data: session ? { session } : null }),
  });
  const goi = (u: string) => callback(new NextRequest(u));
  const goc = "https://site/api/auth/callback?next=%2Fsign-in";

  it("account_not_linked / unable_to_link_account -> auth_error=khac_cach (cáº£ hai kiá"ƒu ná"‘i tham sá"‘)", async () => {
    may.neonAuth.mockReturnValue(phien(null));
    for (const u of [`${goc}&error=account_not_linked`, `${goc}&error=unable_to_link_account`, `${goc}?error=account_not_linked`]) {
      expect((await goi(u)).headers.get("location"), u).toBe("https://site/sign-in?auth_error=khac_cach");
    }
    expect((await goi(`${goc}&error=la_hoac`)).headers.get("location")).toBe("https://site/sign-in?auth_error=1");
  });

  it("Ä‘ang Ä‘Äƒng nháº­p mÃ  gáº¯n khÃ´ng Ä‘Æ°á"£c: vá" láº¡i trang cÅ©, gá"£i Ã½ hiá"‡n láº¡i kÃ¨m cÃ¢u giáº£i thÃ­ch", async () => {
    may.neonAuth.mockReturnValue(phien({ id: "s" }));
    const res = await goi("https://site/api/auth/callback?next=%2Fs%2Fo1&error=unable_to_link_account");
    expect(res.headers.get("location")).toBe("https://site/s/o1");
    expect(res.cookies.get(COOKIE_GAN_LOI)?.value).toBe("gan_khong_khop");
    expect(res.cookies.get(COOKIE_GOI_Y_GAN)?.value).toBe("1");
    const thuong = await goi("https://site/api/auth/callback?next=%2Fs%2Fo1");
    expect(thuong.cookies.get(COOKIE_GAN_LOI)).toBeUndefined();
  });

  it("cÃ³ cÃ¢u chá"¯ cho lá"—i gáº¯n, hai ngÃ´n ngá"¯", () => {
    for (const m of [vi_, en]) expect((m.hocKy.loi as Record<string, string>).gan_khong_khop).toBeTruthy();
  });
});
