// AV1 lô B đợt ba: CSP ngoài trang HTML, dọn trang khi phiên đã hết, tệp công khai.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { trangThaiPhien } from "@/lib/auth/trang_thai_phien";
import { phucVuMedia } from "@/lib/media/phuc_vu";
import proxy from "@/proxy";
import { NextRequest } from "next/server";

// Làm mới phiên có test riêng (tests/auth); ở đây chỉ xem header.
vi.mock("@/lib/auth/proxy", () => ({ refreshSession: async (_yc: unknown, r: unknown) => r }));

vi.mock("@neon/auth/next/server", () => ({ createNeonAuth: () => null }));

const TOI_THIEU = ["object-src 'none'", "base-uri 'none'", "frame-ancestors 'none'"];

async function headerCua(duong: string) {
  vi.resetModules();
  const cfg = (await import("../next.config")).default;
  const ds = await cfg.headers!();
  return Object.fromEntries(ds.filter((r) => r.source === duong).flatMap((r) => r.headers.map((h) => [h.key, h.value])));
}

describe("3.4.3, 3.4.6 CSP ngoài trang HTML", () => {
  it.each([
    "/api/:path((?!media/).*)",
    "/:tinh(icon-192.png|icon-512.png|icon-maskable-512.png|logo.svg|robots.txt|sitemap.xml|manifest.webmanifest|favicon.ico|apple-icon.png)",
    "/_next/static/:path*",
    "/:sw(sw.js|sw-quy-tac.js)",
    "/offline.html",
  ])("%s", async (duong) => {
    const csp = (await headerCua(duong))["Content-Security-Policy"];
    for (const c of TOI_THIEU) expect(csp).toContain(c);
  });

  it("trang mất mạng vẫn chạy được nút thử lại: mã băm khớp đúng nội dung onclick", async () => {
    const html = readFileSync("public/offline.html", "utf-8");
    const ma = /onclick="([^"]+)"/.exec(html)![1];
    const bam = createHash("sha256").update(ma).digest("base64");
    expect((await headerCua("/offline.html"))["Content-Security-Policy"]).toContain(`script-src 'unsafe-hashes' 'sha256-${bam}'`);
  });

  it("tệp media cũng có đủ chỉ thị", async () => {
    const r = await phucVuMedia(
      "11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222/a.mp4".split("/"),
      { url: "https://x.neon.tech/neondb" }, "t",
      { docTep: async () => ({ stream: new ReadableStream(), size: 1, mime: "video/mp4", contentRange: null }) },
      (async () => new Response("true")) as unknown as typeof fetch,
    );
    const csp = r.headers.get("Content-Security-Policy")!;
    for (const c of [...TOI_THIEU, "sandbox"]) expect(csp).toContain(c);
    const loi = await phucVuMedia(["sai"], null, null, null);
    expect(loi.status).toBe(404);
    expect(loi.headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
  });

  it("trang 404 của tệp không tồn tại có CSP nonce, nên vẫn vẽ được", async () => {
    const r = await proxy(new NextRequest("https://c.test/khong-co.js"));
    expect(r.headers.get("Content-Security-Policy")).toContain("'nonce-");
    expect(r.headers.get("x-middleware-rewrite")).toBeNull();
  });

  it("chuyển hướng theo ngôn ngữ và 405 cũng có CSP", async () => {
    const r = await proxy(new NextRequest("https://c.test/", { method: "DELETE" }));
    expect(r.status).toBe(405);
    expect(r.headers.get("Content-Security-Policy")).toContain("default-src 'none'");
    const d = await proxy(new NextRequest("https://c.test/faq", { headers: { cookie: "__Host-cm_ngon_ngu=vi", accept: "text/html" } }));
    expect(d.headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
  });
});

describe("14.3.1 trang đang mở biết phiên đã hết", () => {
  const env = { NEON_AUTH_BASE_URL: "https://a.neon.tech/neondb/auth", NEON_AUTH_COOKIE_SECRET: "x".repeat(40) };
  const coCookie = [{ name: "__Secure-neon-auth.session_token", value: "t" }];
  const tra = (status: number) => (async () => new Response("{}", { status })) as unknown as typeof fetch;
  it("chỉ báo hết khi chắc chắn: không còn cookie, hoặc dịch vụ trả 401", async () => {
    expect(await trangThaiPhien([], env, tra(200))).toBe("het");
    expect(await trangThaiPhien(coCookie, env, tra(401))).toBe("het");
    expect(await trangThaiPhien(coCookie, env, tra(200))).toBe("con");
    expect(await trangThaiPhien(coCookie, env, tra(500))).toBe("khong_ro");
    expect(await trangThaiPhien(coCookie, env, (async () => { throw new Error("mang"); }) as unknown as typeof fetch)).toBe("khong_ro");
    expect(await trangThaiPhien(coCookie, {}, tra(401))).toBe("khong_ro");
  });
});

describe("13.4.7 thư mục công khai chỉ có đuôi tệp chủ đích", () => {
  it("chỉ png, svg, html, js", () => {
    const la = readdirSync("public", { recursive: true }).map(String).filter((t) => !/\.(png|svg|html|js)$/.test(t));
    expect(la).toEqual([]);
  });
});
