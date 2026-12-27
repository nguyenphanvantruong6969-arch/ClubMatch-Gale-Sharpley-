// @vitest-environment jsdom
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import enMsg from "../messages/en.json";
import viMsg from "../messages/vi.json";
import { DOAN_CHUNG, LOCALES, type Locale } from "@/i18n/config";
import { PATHNAMES } from "@/i18n/routes";
import { boNgonNgu, doiDuong, duongChung, ngonNguCuaDuong, trangCuaDuong } from "@/lib/ngon_ngu/duong";
import { docNgonNgu, duongDaChon, ghiNgonNgu } from "@/lib/ngon_ngu/nho";

// NN1 (Truong, 2026-12-25): «can we made the en / vi in the same website? bởi vì đổi qua đổi lại giống như 2 web khác nhau».
const SRC = join(__dirname, "..", "src");
const tep = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? tep(p) : /\.tsx?$/.test(f) ? [p] : []; });
const nguon = tep(SRC).map((p) => [p.slice(SRC.length + 1), readFileSync(p, "utf8")] as const);

describe("địa chỉ của cùng một trang ở hai ngôn ngữ", () => {
  const thay = (mau: string) => mau.replace(/\[(\w+)\]/g, "x-$1");
  const cua = (k: keyof typeof PATHNAMES, l: Locale) => { const v = PATHNAMES[k]; const p = thay(typeof v === "string" ? v : v[l]); return l === "vi" ? p : p === "/" ? "/en" : `/en${p}`; };
  it("mọi trang trong bảng: đi rồi về đúng chỗ cũ, tên trang bên trong giống nhau", () => {
    for (const k of Object.keys(PATHNAMES) as (keyof typeof PATHNAMES)[]) {
      expect(doiDuong(cua(k, "vi"), "en"), k).toBe(cua(k, "en"));
      expect(doiDuong(cua(k, "en"), "vi"), k).toBe(cua(k, "vi"));
      for (const l of LOCALES) {
        expect(doiDuong(cua(k, l), l), k).toBe(cua(k, l));
        expect(trangCuaDuong(cua(k, l)), k).toBe(k);
        expect(ngonNguCuaDuong(cua(k, l)), k).toBe(l);
      }
    }
  });
  it("trang trong cổng và trang lạ chỉ khác tiền tố; giữ nguyên phần đã mã hoá", () => {
    expect(doiDuong("/a/truong-a/hoc-ky/1/phan-bo", "en")).toBe("/en/a/truong-a/hoc-ky/1/phan-bo");
    expect(doiDuong("/en/a/truong-a/hoc-ky/1/phan-bo", "vi")).toBe("/a/truong-a/hoc-ky/1/phan-bo");
    expect(doiDuong("/kh%C3%B4ng-c%C3%B3", "en")).toBe("/en/kh%C3%B4ng-c%C3%B3");
    expect(boNgonNgu("/en")).toBe("/");
    expect(boNgonNgu("/english")).toBe("/english");
  });
  it("không bao giờ tạo ra địa chỉ trỏ sang web khác", () => {
    for (const p of ["//ac.example", "/en//ac.example/x", "///"]) for (const l of LOCALES) expect(doiDuong(p, l)).not.toMatch(/^\/\//);
  });
});

describe("một cây trang cho hai ngôn ngữ", () => {
  it("đường bên trong của hai ngôn ngữ là một", () => {
    expect(duongChung("/vi/faq", DOAN_CHUNG)).toBe("/web/faq");
    expect(duongChung("/en/faq", DOAN_CHUNG)).toBe("/web/faq");
    expect(duongChung("/en", DOAN_CHUNG)).toBe("/web");
  });
  const goi = async (duong: string, h: Record<string, string> = {}) => {
    const { default: proxy } = await import("@/proxy");
    return proxy(new NextRequest(`https://clubmatch.example${duong}`, { headers: h }));
  };
  it("proxy: cùng một trang bên trong, ngôn ngữ nằm trong header của yêu cầu, vẫn đủ CSP có nonce", async () => {
    for (const [duong, l] of [["/hoi-dap?a=1", "vi"], ["/en/faq?a=1", "en"]]) {
      const r = await goi(duong);
      expect(new URL(r.headers.get("x-middleware-rewrite")!).pathname, duong).toBe("/web/faq");
      expect(new URL(r.headers.get("x-middleware-rewrite")!).search, duong).toBe("?a=1");
      expect(r.headers.get("x-middleware-next"), duong).toBeNull();
      expect(r.headers.get("x-middleware-request-x-next-intl-locale"), duong).toBe(l);
      expect(r.headers.get("content-security-policy"), duong).toContain("'nonce-");
      expect(r.headers.get("x-middleware-override-headers"), duong).toContain("x-nonce");
    }
  });
  it("proxy: địa chỉ sai ngôn ngữ vẫn được đưa về đúng địa chỉ như trước", async () => {
    expect(new URL((await goi("/en/hoi-dap")).headers.get("location")!).pathname).toBe("/en/faq");
    expect(new URL((await goi("/vi/hoi-dap")).headers.get("location")!).pathname).toBe("/hoi-dap");
  });
  it("proxy: khách tự gửi header ngôn ngữ thì không có tác dụng", async () => {
    expect((await goi("/hoi-dap", { "x-next-intl-locale": "en" })).headers.get("x-middleware-request-x-next-intl-locale")).toBe("vi");
  });
  it("proxy: đã chọn EN thì mở bằng liên kết tiếng Việt cũng ra tiếng Anh; chưa chọn thì giữ nguyên", async () => {
    // Đúng như service worker gửi lại yêu cầu mở trang: Sec-Fetch không còn nói «document» / «none».
    const h = { accept: "text/html", host: "clubmatch.example", "sec-fetch-dest": "empty", "sec-fetch-site": "same-origin" };
    const r = await goi("/hoi-dap?a=1", { ...h, cookie: "cm_ngon_ngu=en" });
    expect(r.status).toBe(307);
    expect(r.headers.get("location")).toBe("https://clubmatch.example/en/faq?a=1");
    expect(r.headers.get("cache-control")).toContain("no-store");
    expect((await goi("/hoi-dap", h)).status).toBe(200);
  });
  it("không tệp nào đọc ngôn ngữ từ params: ở đó luôn là đoạn chung", () => {
    for (const [ten, s] of nguon) {
      if (ten === "app/[locale]/layout.tsx") continue;
      expect(s, ten).not.toMatch(/params: Promise<\{ locale\b|useParams<\{[^}]*\blocale\b|\{[^{}\n]*\blocale\b[^{}\n]*\} = (await |use\()params/);
      expect(s, ten).not.toMatch(/setRequestLocale|usePathname[^\n]*@\/i18n\/navigation/);
    }
  });
  it("không dùng chữ đã dịch hay địa chỉ làm key: đổi ngôn ngữ thì phần tử sẽ bị dựng lại (mục đang mở đóng lại)", () => {
    for (const [ten, s] of nguon) expect(s, ten).not.toMatch(/key=\{\w+\.(title|q|href|nhan)\}|key=\{t\w*\(|<(?!option)\w+ key=\{(\w+)\}>(?:<\w+[^>]*>)?\{\2\}</);
  });
});

describe("nhớ ngôn ngữ đã chọn", () => {
  it("cookie của chính mình, một năm; giá trị lạ coi như chưa chọn", () => {
    expect(ghiNgonNgu("en")).toBe("cm_ngon_ngu=en; Path=/; Max-Age=31536000; SameSite=Lax");
    expect(docNgonNgu("a=1; cm_ngon_ngu=vi")).toBe("vi");
    for (const c of ["", "cm_ngon_ngu=", "cm_ngon_ngu=fr", "x_cm_ngon_ngu=en", null]) expect(docNgonNgu(c)).toBeNull();
  });
  const yc = (o: Partial<Parameters<typeof duongDaChon>[0]>) => duongDaChon({ method: "GET", pathname: "/hoi-dap", chon: "en", accept: "text/html,application/xhtml+xml,*/*;q=0.8", referer: null, host: "clubmatch.example", ...o });
  it("chỉ áp khi mở trang từ bên ngoài", () => {
    expect(yc({})).toBe("/en/faq");
    expect(yc({ referer: "https://chat.example/" })).toBe("/en/faq");
    expect(yc({ referer: "khong-phai-dia-chi" })).toBe("/en/faq");
    expect(yc({ pathname: "/en/faq", chon: "vi" })).toBe("/hoi-dap");
    expect(yc({ referer: "https://clubmatch.example/en/faq" })).toBeNull(); // mở thẻ mới từ nút VI / EN
    expect(yc({ accept: "*/*" })).toBeNull(); // dữ liệu của router
    expect(yc({ accept: null })).toBeNull();
    expect(yc({ method: "POST" })).toBeNull(); // gửi biểu mẫu
    expect(yc({ chon: undefined })).toBeNull();
    expect(yc({ chon: "fr" })).toBeNull();
    expect(yc({ chon: "vi" })).toBeNull();
  });
});

const dh = vi.hoisted(() => ({ duong: "/hoi-dap", lamMoi: 0 }));
vi.mock("server-only", () => ({}));
// Làm mới phiên có test riêng (tests/auth); ở đây chỉ xem địa chỉ và header.
vi.mock("@/lib/auth/proxy", () => ({ refreshSession: async (_yc: unknown, r: unknown) => r }));
vi.mock("next/navigation", async (goc) => ({ ...(await goc<object>()), usePathname: () => dh.duong, useRouter: () => bo }));
const bo = { refresh: () => { dh.lamMoi++; } };

describe("trong trình duyệt", () => {
  let hop: HTMLDivElement, root: Root;
  const dat = async (l: Locale) => {
    const { default: LocaleSwitch } = await import("@/components/LocaleSwitch");
    const { default: GiuNgonNgu } = await import("@/components/GiuNgonNgu");
    await act(async () => root.render(createElement(NextIntlClientProvider, { locale: l, messages: (l === "en" ? enMsg : viMsg) as never, timeZone: "UTC" } as never, createElement(GiuNgonNgu), createElement(LocaleSwitch))));
  };
  const nut = (l: Locale) => hop.querySelector<HTMLAnchorElement>(`a[lang=${l}]`)!;
  const bam = (l: Locale, o: MouseEventInit = {}) => { const e = new MouseEvent("click", { bubbles: true, cancelable: true, ...o }); act(() => void nut(l).dispatchEvent(e)); return e.defaultPrevented; };
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    document.cookie = "cm_ngon_ngu=; Path=/; Max-Age=0";
    window.history.replaceState(null, "", "/hoi-dap?x=1#cau-2");
    Object.assign(dh, { duong: "/hoi-dap", lamMoi: 0 });
    hop = document.body.appendChild(document.createElement("div"));
    root = createRoot(hop);
  });
  afterEach(() => { act(() => root.unmount()); hop.remove(); });

  it("vẫn là hai liên kết thật; Ctrl + bấm để trình duyệt mở thẻ mới", async () => {
    await dat("vi");
    expect(nut("vi").getAttribute("href")).toBe("/hoi-dap");
    expect(nut("en").getAttribute("href")).toBe("/en/faq");
    expect(bam("en", { ctrlKey: true })).toBe(false);
    expect(document.cookie).not.toContain("cm_ngon_ngu");
  });
  it("bấm EN: đổi địa chỉ tại chỗ (giữ tham số và neo), nhớ lựa chọn, không thêm bước vào lịch sử, rồi lấy chữ mới một lần", async () => {
    await dat("vi");
    const dai = window.history.length;
    expect(dh.lamMoi).toBe(0);
    expect(bam("en")).toBe(true);
    expect(window.location.pathname + window.location.search + window.location.hash).toBe("/en/faq?x=1#cau-2");
    expect(window.history.length).toBe(dai);
    expect(document.cookie).toContain("cm_ngon_ngu=en");
    dh.duong = "/en/faq";
    await dat("vi"); // địa chỉ đã đổi, chữ chưa tới
    expect(dh.lamMoi).toBeGreaterThanOrEqual(1);
    expect(nut("en").getAttribute("aria-current")).toBe("true");
    expect(hop.querySelector(".lang-switch")!.getAttribute("aria-busy")).toBe("true");
    const lan = dh.lamMoi;
    await dat("en"); // chữ đã tới
    expect(hop.querySelector(".lang-switch")!.hasAttribute("aria-busy")).toBe(false);
    expect(dh.lamMoi).toBe(lan);
  });
  it("máy chủ cứ trả sai ngôn ngữ thì thôi sau vài lượt, không gọi mãi", async () => {
    dh.duong = "/en/faq";
    for (let i = 0; i < 8; i++) await dat("vi");
    expect(dh.lamMoi).toBeLessThanOrEqual(3);
  });
  it("bấm lại ngôn ngữ đang xem: không làm gì", async () => {
    await dat("vi");
    expect(bam("vi")).toBe(true);
    expect(document.cookie).not.toContain("cm_ngon_ngu");
  });
  it("Quay lại một địa chỉ cũ của ngôn ngữ kia: mở bằng ngôn ngữ đã chọn, giữ history.state của Next", async () => {
    await dat("en");
    document.cookie = ghiNgonNgu("en");
    window.history.replaceState({ __NA: true, cay: 1 }, "", "/cach-hoat-dong");
    window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
    expect(window.location.pathname).toBe("/en/how-it-works");
    expect(window.history.state).toEqual({ __NA: true, cay: 1 });
  });
  it("chưa chọn ngôn ngữ nào thì Quay lại không đổi địa chỉ", async () => {
    await dat("vi");
    window.history.replaceState(null, "", "/en/faq");
    window.dispatchEvent(new PopStateEvent("popstate"));
    expect(window.location.pathname).toBe("/en/faq");
  });
  it("phần đang đọc đứng yên khi chữ phía trên dài ra", async () => {
    const { layNeo, traNeo } = await import("@/lib/ngon_ngu/neo_cuon");
    const main = document.body.appendChild(Object.assign(document.createElement("main"), { id: "main" }));
    const doan = main.appendChild(Object.assign(document.createElement("p"), { textContent: "Đoạn đang đọc" }));
    let dinh = 120;
    doan.getBoundingClientRect = () => ({ top: dinh, bottom: dinh + 40 }) as DOMRect;
    document.elementsFromPoint = () => [doan, main, document.body];
    const cuon = vi.spyOn(window, "scrollBy").mockImplementation(() => {});
    Object.defineProperty(window, "scrollY", { value: 900, configurable: true });
    const neo = layNeo();
    dinh = 187;
    traNeo(neo);
    expect(cuon).toHaveBeenCalledWith({ top: 67, behavior: "instant" });
    // BT10: hình trang trí (đung đưa theo nhịp) không làm neo; lấy dòng chữ nằm dưới nó.
    const hinh = main.appendChild(Object.assign(document.createElement("div"), { textContent: "Trang trí" }));
    hinh.setAttribute("role", "img");
    document.elementsFromPoint = () => [hinh, doan, main];
    expect(layNeo()?.[0].el).toBe(doan);
    document.elementsFromPoint = () => [main.appendChild(document.createElement("section")), main];
    expect(layNeo()).toBeNull(); // chỉ thấy khung bao, không có dòng nào để giữ
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
    expect(layNeo()).toBeNull(); // đang ở đầu trang: không cần giữ
    main.remove();
    cuon.mockRestore();
  });
});
