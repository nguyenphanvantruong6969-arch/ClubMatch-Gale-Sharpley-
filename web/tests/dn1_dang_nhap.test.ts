import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";

// DN1 (Truong, 2026-12-26): nhiều cách đăng nhập. Microsoft mặc định TẮT.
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

describe("DN1: cờ bật Microsoft", () => {
  it("mặc định tắt; chỉ giá trị 1 mới bật", () => {
    for (const env of [{}, { AUTH_MICROSOFT_BAT: "" }, { AUTH_MICROSOFT_BAT: "0" }, { AUTH_MICROSOFT_BAT: "false" }]) {
      expect(nhaDangBat(env)).toEqual(["google"]);
    }
    expect(nhaDangBat({ AUTH_MICROSOFT_BAT: "1" })).toEqual(["google", "microsoft"]);
  });

  it("đang tắt thì gọi thẳng server action cũng không tới Neon Auth", async () => {
    const r = await signInWithMicrosoft(null, fd({}));
    expect(r.ok).toBe(false);
    expect(may.social).not.toHaveBeenCalled();
    expect(may.redirect).not.toHaveBeenCalled();
  });

  it("đang bật: tên nhà cung cấp do máy chủ đặt, địa chỉ quay về dựng từ gốc của ta", async () => {
    vi.stubEnv("AUTH_MICROSOFT_BAT", "1");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://clubmatch.example");
    await signInWithMicrosoft(null, fd({ provider: "github", next: "https://evil.example", callbackURL: "https://evil.example" }));
    const cb = "https://clubmatch.example/api/auth/callback?cach=microsoft&next=%2F";
    expect(may.social).toHaveBeenCalledWith({ provider: "microsoft", callbackURL: cb, errorCallbackURL: cb, disableRedirect: true });
    expect(may.redirect).toHaveBeenCalledWith("https://login.microsoftonline.com/x");
    may.social.mockClear();
    await signInWithGoogle(null, fd({ provider: "microsoft" }));
    expect(may.social.mock.calls[0][0].provider).toBe("google");
    expect(may.social.mock.calls[0][0].callbackURL).toBe("https://clubmatch.example/api/auth/callback?cach=google&next=%2F");
  });
});

describe("DN1: trang đăng nhập", () => {
  const dung = (m: object, locale: string, coMicrosoft: boolean, loi: "chung" | "khac_cach" | null = null) =>
    renderToStaticMarkup(
      h(NextIntlClientProvider, { locale, messages: m, timeZone: "Asia/Ho_Chi_Minh" } as never,
        h(SignInForm, { next: "/sign-in", siteKey: null, loi, coMicrosoft })),
    );

  it("tắt: chỉ Google và email; bật: thêm Microsoft ngay dưới Google, logo bốn màu", () => {
    const tat = dung(vi_, "vi", false);
    expect(tat).toContain("Tiếp tục với Google");
    expect(tat).not.toContain("Microsoft");
    const bat = dung(vi_, "vi", true);
    expect(bat).toContain("Tiếp tục với Microsoft");
    expect(bat.indexOf("Tiếp tục với Google")).toBeLessThan(bat.indexOf("Tiếp tục với Microsoft"));
    for (const mau of ["#F25022", "#7FBA00", "#00A4EF", "#FFB900"]) expect(bat).toContain(mau);
    expect(dung(en, "en", true)).toContain("Continue with Microsoft");
    // Một điểm nhấn: chỉ nút gửi mã tô đầy.
    expect(bat.match(/btn-primary/g)).toHaveLength(1);
  });

  it("email đã dùng cách khác: chỉ bảo dùng lại cách cũ, không nói gì thêm", () => {
    for (const [m, l] of [[vi_, "vi"], [en, "en"]] as const) {
      const cau = m.errors.auth.account_not_linked;
      expect(dung(m, l, true, "khac_cach")).toContain(cau);
      expect(cau).not.toMatch(/google|microsoft|email|tồn tại|exists/i);
    }
  });

  it("chữ giới thiệu nhắc Microsoft chỉ khi bật; hai trang dẫn sang nhau", () => {
    for (const m of [vi_, en]) {
      expect(m.auth.lede).not.toContain("Microsoft");
      expect(m.auth.ledeMicrosoft).toContain("Microsoft");
    }
    expect(readFileSync("src/app/[locale]/vao/page.tsx", "utf8")).toContain('href="/sign-in"');
    expect(readFileSync("src/app/[locale]/sign-in/page.tsx", "utf8")).toContain('href="/vao"');
  });
});

describe("DN1: quay về từ nhà cung cấp kèm lỗi", () => {
  const phien = (session: unknown) => ({
    middleware: () => async () => NextResponse.next(),
    getSession: async () => ({ data: session ? { session } : null }),
  });
  const goi = (u: string) => callback(new NextRequest(u));
  const goc = "https://site/api/auth/callback?next=%2Fsign-in";

  it("account_not_linked / unable_to_link_account -> auth_error=khac_cach (cả hai kiểu nối tham số)", async () => {
    may.neonAuth.mockReturnValue(phien(null));
    for (const u of [`${goc}&error=account_not_linked`, `${goc}&error=unable_to_link_account`, `${goc}?error=account_not_linked`]) {
      expect((await goi(u)).headers.get("location"), u).toBe("https://site/sign-in?auth_error=khac_cach");
    }
    expect((await goi(`${goc}&error=la_hoac`)).headers.get("location")).toBe("https://site/sign-in?auth_error=1");
  });

  it("đang đăng nhập mà gắn không được: về lại trang cũ, gợi ý hiện lại kèm câu giải thích", async () => {
    may.neonAuth.mockReturnValue(phien({ id: "s" }));
    const res = await goi("https://site/api/auth/callback?next=%2Fs%2Fo1&error=unable_to_link_account");
    expect(res.headers.get("location")).toBe("https://site/s/o1");
    expect(res.cookies.get(COOKIE_GAN_LOI)?.value).toBe("gan_khong_khop");
    expect(res.cookies.get(COOKIE_GOI_Y_GAN)?.value).toBe("1");
    const thuong = await goi("https://site/api/auth/callback?next=%2Fs%2Fo1");
    expect(thuong.cookies.get(COOKIE_GAN_LOI)).toBeUndefined();
  });

  it("nhật ký ghi cách đăng nhập trên địa chỉ quay về; giá trị lạ bị bỏ (ASVS 16.3.1)", async () => {
    const ghi = vi.spyOn(console, "log").mockImplementation(() => {});
    may.neonAuth.mockReturnValue(phien({ id: "s" }));
    await goi("https://site/api/auth/callback?cach=microsoft&next=%2Fs%2Fo1");
    await goi("https://site/api/auth/callback?cach=ai%40b.vn&next=%2Fs%2Fo1");
    may.neonAuth.mockReturnValue(phien(null));
    await goi("https://site/api/auth/callback?cach=google&next=%2Fs%2Fo1&error=la_hoac");
    const d = ghi.mock.calls.map((c) => JSON.parse(String(c[0])) as { cach?: string; ket_qua: string });
    expect(d.map((o) => [o.cach, o.ket_qua])).toEqual([["microsoft", "thanh_cong"], [undefined, "thanh_cong"], ["google", "that_bai"]]);
    ghi.mockRestore();
  });

  it("đang đăng nhập: mọi lỗi khác rỗng đều có câu giải thích, không chép lại giá trị; không lỗi thì không đặt gì", async () => {
    may.neonAuth.mockReturnValue(phien({ id: "s" }));
    const goc2 = "https://site/api/auth/callback?next=%2Fs%2Fo1";
    for (const u of ["&error=email_does_not_match", "&error=account_already_linked_to_different_user", "&error=email_doesn't_match", "?error=email_doesn't_match", "&error=la_hoac_%3Cb%3E"]) {
      const res = await goi(goc2 + u);
      expect(res.cookies.get(COOKIE_GAN_LOI)?.value, u).toBe("gan_khong_khop");
      expect(res.headers.get("location"), u).toBe("https://site/s/o1");
    }
    for (const u of ["", "&error="]) {
      const res = await goi(goc2 + u);
      expect([res.cookies.get(COOKIE_GAN_LOI), res.cookies.get(COOKIE_GOI_Y_GAN)], u).toEqual([undefined, undefined]);
    }
  });

  it("có câu chữ cho lỗi gắn, hai ngôn ngữ", () => {
    for (const m of [vi_, en]) expect((m.hocKy.loi as Record<string, string>).gan_khong_khop).toBeTruthy();
  });
});
