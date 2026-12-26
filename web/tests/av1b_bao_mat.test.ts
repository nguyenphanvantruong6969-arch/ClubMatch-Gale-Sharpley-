// AV1 lô B: các biện pháp ASVS sửa trong mã và cấu hình.
import { describe, expect, it, vi } from "vitest";
import { cungNguon, duocDungMaQuaGet } from "@/lib/bao_mat/nguon_goc";
import { dungCsp } from "@/lib/bao_mat/csp";
import { kiemNoiDung } from "@/lib/lam_bai/noi_dung_tep";
import { xuLyLamBai } from "@/lib/lam_bai/api";
import { taoXlsx } from "@/lib/xuat/xlsx";
import { csv } from "@/lib/phan_bo/goi_y_chi_tieu";
import { phucVuMedia } from "@/lib/media/phuc_vu";
import { COOKIE_MA, docMaNho, xoaMaNho } from "@/lib/thanh_vien/du_lieu";
import { Rest } from "@/lib/db/rest";
import { POST as baoCsp } from "@/app/api/csp-bao-cao/route";

const G = "https://clubmatch.test";
const yc = (h: Record<string, string>, u = `${G}/api/x`) => new Request(u, { method: "POST", headers: h });

describe("3.5.1 cùng nguồn cho route POST dùng cookie", () => {
  it("nhận yêu cầu của chính trang, từ chối trang khác và yêu cầu không rõ nguồn", () => {
    expect(cungNguon(yc({ "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(cungNguon(yc({ origin: G }))).toBe(true);
    expect(cungNguon(yc({ origin: "https://khac.test" }))).toBe(false);
    expect(cungNguon(yc({ origin: "null" }))).toBe(false);
    expect(cungNguon(yc({ "sec-fetch-site": "cross-site", origin: G }))).toBe(false);
    expect(cungNguon(yc({ "sec-fetch-site": "same-site" }))).toBe(false);
    expect(cungNguon(yc({}))).toBe(false);
  });
});

describe("3.5.3 đường GET có đổi dữ liệu", () => {
  const get = (h: Record<string, string>) => new Request(`${G}/api/moi/dung-ma`, { headers: h });
  it("nhận chuyển trang (kể cả về từ Google) và gọi cùng nguồn, từ chối tải tài nguyên từ trang khác", () => {
    expect(duocDungMaQuaGet(get({}))).toBe(true); // trình duyệt cũ không gửi Sec-Fetch
    expect(duocDungMaQuaGet(get({ "sec-fetch-site": "cross-site", "sec-fetch-mode": "navigate", "sec-fetch-dest": "document" }))).toBe(true);
    expect(duocDungMaQuaGet(get({ "sec-fetch-site": "same-origin", "sec-fetch-mode": "cors", "sec-fetch-dest": "empty" }))).toBe(true);
    expect(duocDungMaQuaGet(get({ "sec-fetch-site": "cross-site", "sec-fetch-mode": "no-cors", "sec-fetch-dest": "image" }))).toBe(false);
    expect(duocDungMaQuaGet(get({ "sec-fetch-site": "cross-site", "sec-fetch-mode": "navigate", "sec-fetch-dest": "iframe" }))).toBe(false);
  });
});

describe("3.4 header", () => {
  it("base-uri none và có nơi nhận báo cáo vi phạm", () => {
    const csp = dungCsp({ nonce: "AAAAAAAAAAAAAAAAAAAAAA==" });
    expect(csp).toContain("base-uri 'none'");
    expect(csp).toContain("report-uri /api/csp-bao-cao");
  });

  it("COOP cho mọi phản hồi, CSP và CORP cho API, Clear-Site-Data khi đăng xuất, charset cho SVG", async () => {
    vi.resetModules();
    const cfg = (await import("../next.config")).default;
    const ds = await cfg.headers!();
    const cua = (src: string) => Object.fromEntries(ds.filter((r) => r.source === src).flatMap((r) => r.headers.map((h) => [h.key, h.value])));
    expect(cua("/:path*")["Cross-Origin-Opener-Policy"]).toBe("same-origin");
    expect(cua("/api/:path((?!media/).*)")["Content-Security-Policy"]).toBe("default-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    expect(cua("/api/:path((?!media/).*)")["Cross-Origin-Resource-Policy"]).toBe("same-origin");
    for (const s of ["/dang-xuat", "/en/sign-out"]) {
      expect(cua(s)["Clear-Site-Data"]).toBe('"cache", "storage"');
      expect(ds.find((r) => r.source === s)?.has).toEqual([{ type: "header", key: "next-action" }]);
    }
    expect(cua("/logo.svg")["Content-Type"]).toBe("image/svg+xml; charset=utf-8");
  });

  it("nhận báo cáo CSP: chỉ ghi chỉ thị và gốc bị chặn, bỏ quá cỡ", async () => {
    const ghi = vi.spyOn(console, "warn").mockImplementation(() => {});
    const gui = (than: string) => baoCsp(new Request(`${G}/api/csp-bao-cao`, { method: "POST", body: than }));
    const r = await gui(JSON.stringify({ "csp-report": { "violated-directive": "script-src\nx", "blocked-uri": "https://a.test/x?token=bimat", "document-uri": `${G}/?ma=1` } }));
    expect(r.status).toBe(204);
    expect(ghi).toHaveBeenCalledTimes(1);
    const dong = String(ghi.mock.calls[0][0]);
    expect(dong).toContain("https://a.test");
    expect(dong).not.toMatch(/bimat|ma=1|\n/);
    expect((await gui("x".repeat(9000))).status).toBe(204);
    expect((await gui("{")).status).toBe(204);
    expect(ghi).toHaveBeenCalledTimes(1);
    ghi.mockRestore();
  });
});

const b = (...x: (number | string)[]) => new Uint8Array(x.flatMap((v) => (typeof v === "string" ? [...v].map((c) => c.charCodeAt(0)) : [v])));

describe("5.2.2 byte đầu của tệp khớp loại khai báo", () => {
  it.each([
    ["image/jpeg", b(0xff, 0xd8, 0xff, 0xe0)],
    ["image/png", b(0x89, "PNG", 0x0d, 0x0a, 0x1a, 0x0a)],
    ["image/webp", b("RIFF", 0, 0, 0, 0, "WEBP")],
    ["video/webm", b(0x1a, 0x45, 0xdf, 0xa3)],
    ["video/mp4", b(0, 0, 0, 0x20, "ftypisom")],
    ["video/quicktime", b(0, 0, 0, 0x14, "ftypqt  ")],
    ["image/heic", b(0, 0, 0, 0x18, "ftypheic")],
    ["image/heif", b(0, 0, 0, 0x18, "ftypmif1")],
  ])("%s đúng thì nhận, HTML giả thì không", (mime, dau) => {
    expect(kiemNoiDung(mime, dau)).toBe(true);
    expect(kiemNoiDung(mime, b("<!doctype html><script>"))).toBe(false);
    expect(kiemNoiDung(mime, b())).toBe(false);
  });
  it("loại ngoài danh sách thì không nhận", () => expect(kiemNoiDung("text/html", b("<"))).toBe(false));

  it("xác nhận tệp: nội dung không khớp thì không ghi sổ", async () => {
    const A = "11111111-1111-4111-8111-111111111111", Q = "22222222-2222-4222-8222-222222222222";
    const ghiTep = vi.fn(async () => {});
    const kho = {
      kyTaiLen: async () => ({ token: "t", pathname: "p" }),
      xemTep: async () => ({ size: 10, mime: "image/png" }),
      dauTep: async () => b("<html>"),
      ghiTep,
    };
    const goi = (async () => new Response("true")) as unknown as typeof fetch;
    const r = await xuLyLamBai("xac-nhan-tep", JSON.stringify({ attempt: A, question: Q, path: `${A}/${Q}/abcdefgh.png` }),
      { url: "https://x.neon.tech/neondb" }, "t", goi, undefined, kho);
    expect(r.body.errors[0].code).toBe("media_khong_hop_le");
    expect(ghiTep).not.toHaveBeenCalled();
  });
});

describe("1.2.10 công thức trong bảng tính", () => {
  it("xlsx thêm dấu nháy đơn trước = + - @ tab và NUL", () => {
    const tep = Buffer.from(taoXlsx([{ ten: "a", dong: [["=1+1", "+1", "-1", "@a", "\tx", "An", 5, -5]] }])).toString("utf-8");
    for (const s of ["'=1+1", "'+1", "'-1", "'@a", "'\tx"]) expect(tep).toContain(`>${s}<`);
    expect(tep).toContain(">An<");
    expect(tep).toContain("<v>-5</v>");
  });
  it("csv thêm dấu nháy đơn trước NUL", () => expect(csv([["\u0000=1"]])).toContain("'\u0000=1"));
});

describe("5.4.1 tệp media có tên", () => {
  it("inline kèm tên tệp", async () => {
    const p = "11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222/abcdefgh.mp4";
    const kho = { docTep: async () => ({ stream: new ReadableStream(), size: 1, mime: "video/mp4", contentRange: null }) };
    const goi = (async () => new Response("true")) as unknown as typeof fetch;
    const r = await phucVuMedia(p.split("/"), { url: "https://x.neon.tech/neondb" }, "t", kho, goi);
    expect(r.headers.get("Content-Disposition")).toBe('inline; filename="abcdefgh.mp4"');
  });
});

describe("3.3.1 cookie mã mời có tiền tố __Host-", () => {
  it("đọc tên mới trước, còn đọc tên cũ, xoá cả hai", () => {
    expect(COOKIE_MA).toBe("__Host-cm_ma_moi");
    const kho = (o: Record<string, string>) => ({ get: (k: string) => (k in o ? { value: o[k] } : undefined) });
    expect(docMaNho(kho({ "__Host-cm_ma_moi": "MOI", cm_ma_moi: "CU" }))).toBe("MOI");
    expect(docMaNho(kho({ cm_ma_moi: "CU" }))).toBe("CU");
    expect(docMaNho(kho({}))).toBeUndefined();
    const xoa: unknown[][] = [];
    xoaMaNho({ set: (...x: unknown[]) => void xoa.push(x), delete: (x: unknown) => void xoa.push([x]) });
    expect(xoa).toEqual([["__Host-cm_ma_moi", "", { path: "/", secure: true, maxAge: 0 }], ["cm_ma_moi"]]);
  });
});

describe("15.3.2 lời gọi đi ra không theo chuyển hướng", () => {
  it("Data API", async () => {
    let init: RequestInit | undefined;
    const goi = (async (_u: string, i: RequestInit) => { init = i; return new Response("[]"); }) as unknown as typeof fetch;
    await new Rest({ url: "https://x.neon.tech/neondb" }, "t", goi).select("term");
    expect(init?.redirect).toBe("error");
  });
});

describe("14.2.1 liên kết mời để mã sau #", () => {
  it("ô nhập mã tự điền từ #ma=", async () => {
    const { boMaMoi } = await import("@/lib/thanh_vien/ma_moi");
    expect(boMaMoi("#ma=abcde12345")).toBe("ABCDE12345");
    const { readFileSync } = await import("node:fs");
    expect(readFileSync("src/app/[locale]/a/[org]/thanh-vien/page.tsx", "utf-8")).toContain("#ma=${code}");
    expect(readFileSync("src/app/[locale]/join/actions.ts", "utf-8")).not.toContain("?ma=");
  });
});

describe("3.3 cookie tuỳ chọn có tiền tố __Host- khi chạy https", () => {
  it("ghi tên mới kèm Secure trên https, giữ tên cũ trên http", async () => {
    const { ghiCheDo } = await import("@/lib/giao_dien/che_do");
    const { ghiNgonNgu } = await import("@/lib/ngon_ngu/nho");
    const { ghiDongY } = await import("@/lib/dong_y_cookie/dong_y");
    for (const s of [ghiCheDo("dark", true), ghiNgonNgu("en", true), ghiDongY({ phanTich: false, luc: 0 }, true)]) {
      expect(s).toMatch(/^__Host-cm_[a-z_]+=/);
      expect(s).toContain("; Path=/");
      expect(s).toContain("; Secure");
      expect(s).not.toContain("Domain");
    }
    expect(ghiCheDo("dark")).toBe("cm_theme=dark; Path=/; Max-Age=31536000; SameSite=Lax");
    expect(ghiNgonNgu("en")).toBe("cm_ngon_ngu=en; Path=/; Max-Age=31536000; SameSite=Lax");
  });
  it("đọc tên mới trước, còn đọc tên cũ", async () => {
    const { docCheDo } = await import("@/lib/giao_dien/che_do");
    const { docNgonNgu } = await import("@/lib/ngon_ngu/nho");
    const { docDongY } = await import("@/lib/dong_y_cookie/dong_y");
    const { docCookieMay } = await import("@/lib/bao_mat/ten_cookie");
    expect(docCheDo("cm_theme=light; __Host-cm_theme=dark")).toBe("dark");
    expect(docCheDo("cm_theme=dark")).toBe("dark");
    expect(docNgonNgu("cm_ngon_ngu=vi; __Host-cm_ngon_ngu=en")).toBe("en");
    const t = Math.floor(Date.now() / 1000);
    expect(docDongY(`cm_dong_y=v1.pt0.t${t}; __Host-cm_dong_y=v1.pt1.t${t}`, Date.now())?.phanTich).toBe(true);
    const jar = (o: Record<string, string>) => ({ get: (k: string) => (k in o ? { value: o[k] } : undefined) });
    expect(docCookieMay(jar({ x: "cu", "__Host-x": "moi" }), "x")).toBe("moi");
    expect(docCookieMay(jar({ x: "cu" }), "x")).toBe("cu");
  });
});
