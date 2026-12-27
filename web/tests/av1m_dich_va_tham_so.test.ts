import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { dichDangNhapHopLe } from "../src/lib/auth/dich_ngoai";
import { socialFlow } from "../src/lib/auth/flows";
import { lienKetGoogle } from "../src/lib/ma_ca_nhan/gan";
import { docFlash } from "../src/lib/portal/dieu_huong";

vi.mock("server-only", () => ({}));
const GOC = "https://ep.neonauth.tech/neondb/auth";

describe("AV1: chỉ tự chuyển ra tên máy trong danh sách (ASVS 3.7.2)", () => {
  it("Google, Microsoft và chính dịch vụ đăng nhập được; mọi nơi khác thì không", () => {
    for (const u of ["https://accounts.google.com/o/oauth2/v2/auth?x=1", "https://login.microsoftonline.com/common/oauth2", `${GOC}/sign-in/x`]) {
      expect(dichDangNhapHopLe(u, GOC), u).toBe(true);
    }
    for (const u of ["https://accounts.google.com.evil.test/a", "https://evil.test/?u=https://accounts.google.com", "http://accounts.google.com/a",
      "https://a@evil.test", "https://user@accounts.google.com/a", "//accounts.google.com", "javascript:alert(1)", "", "https://x.neonauth.tech/a"]) {
      expect(dichDangNhapHopLe(u, GOC), u).toBe(false);
    }
  });

  it("đăng nhập ngoài và gắn Google từ chối địa chỉ lạ do dịch vụ trả về", async () => {
    const auth = { socialUrl: vi.fn(async () => ({ data: { url: "https://evil.test/x" }, error: null })) };
    const r = await socialFlow("google", "https://site/cb", { auth: auth as never, verifyCaptcha: async () => true, nhaBat: ["google"] });
    expect(r.ok).toBe(false);
    const fetcher = (async () => new Response(JSON.stringify({ url: "https://evil.test/x" }))) as typeof fetch;
    expect(await lienKetGoogle({ baseUrl: GOC, cookie: "c", origin: "https://site", callbackURL: "https://site/cb", fetcher })).toEqual({ loi: "loi_chung" });
  });
});

const tep = (d: string): string[] => readdirSync(d, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? tep(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : []));

describe("AV1: tham số lặp và khoá lạ trên địa chỉ (ASVS 15.3.6, 15.3.7)", () => {
  it("mọi trang khai `searchParams` có thể là mảng, nên trình kiểm kiểu bắt phải xử lý", () => {
    // Trang Phiên đang mở thuộc mục PK1: chỉ so bằng với hai chuỗi, mảng không khớp.
    const sai = tep("src/app").filter((p) => p.endsWith("page.tsx") && !p.includes("/sessions/")).filter((p) => {
      const s = readFileSync(p, "utf8");
      return /searchParams\s*[:,]/.test(s) && !/searchParams: Promise<Record<string, string \| string\[\] \| undefined>>/.test(s);
    });
    expect(sai).toEqual([]);
  });

  it("khoá `__proto__` trên địa chỉ không đụng tới nguyên mẫu", () => {
    const f = docFlash({ loi: "du_lieu_sai", p: '{"__proto__":{"bi":1},"constructor":"x","n":2}' });
    expect(f && "loi" in f && f.loi.params).toEqual({ constructor: "x", n: 2 });
    expect(({} as Record<string, unknown>).bi).toBeUndefined();
  });
});

describe("AV1: mã mời và mã phụ huynh không đọc từ chuỗi truy vấn (ASVS 14.2.1)", () => {
  it("trang Tham gia và Phụ huynh không lấy `ma` từ địa chỉ; dán liên kết cũ vào ô vẫn ra mã", async () => {
    for (const p of ["src/app/[locale]/join/page.tsx", "src/app/[locale]/parent/page.tsx"]) {
      expect(readFileSync(p, "utf8"), p).not.toMatch(/sp\.ma\b|mot\("ma"\)|searchParams[^\n]*\bma\b/);
    }
    const { chuanHoaMaMoi } = await import("../src/lib/thanh_vien/ma_moi");
    expect(chuanHoaMaMoi("https://x.vn/join?ma=ABCDE12345")).toBe("ABCDE12345");
  });
});
