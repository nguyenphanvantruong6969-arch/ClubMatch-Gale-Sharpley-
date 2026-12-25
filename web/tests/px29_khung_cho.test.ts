import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { KHUNG, khoaTrang, khungCua } from "../src/lib/giao_dien/khung_cho";
import en from "../messages/en.json";
import vi from "../messages/vi.json";

// PX29: mọi trang có khung chờ đúng hình, tên thật, và lần soát đồng ý vẫn đứng trước nội dung (DESIGN.md mục 8, luật L18).
const GOC = join(__dirname, "../src/app/[locale]");
const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
function* tim(d: string, ten: string): Generator<string> {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) yield* tim(p, ten);
    else if (f === ten) yield p;
  }
}
const lay = (o: unknown, k: string): unknown => k.split(".").reduce<unknown>((x, y) => (x as Record<string, unknown> | undefined)?.[y], o);
/** `a/[org]/hoc-ky/[term]/phan-bo/page.tsx` → `a/hoc-ky/*` + `/phan-bo`. */
const khoaTep = (p: string) => relative(GOC, p).split("/").slice(0, -1).filter((x) => x !== "[org]").map((x) => (x.startsWith("[") ? "*" : x)).join("/");
const trangCong = ["s", "t", "a"].flatMap((c) => [...tim(join(GOC, c), "page.tsx")]);

describe("PX29: bảng khung chờ", () => {
  it.each(trangCong.map((p) => [khoaTep(p), p]))("%s có hình riêng và tên khớp <h1> của trang", (khoa, p) => {
    const k = KHUNG[khoa];
    expect(k, `thêm ${khoa} vào KHUNG`).toBeTruthy();
    if (!k.ten) return;
    for (const m of [vi, en]) expect(typeof lay(m, k.ten), k.ten).toBe("string");
    const tep = readFileSync(p, "utf8");
    const h1 = [...tep.matchAll(/<h1>\{(\w+)\.giu\("([\w.]+)"\)\}<\/h1>/g)];
    expect(h1.length, "trang có <h1> chữ cố định").toBeGreaterThan(0);
    expect(h1.some(([, , cuoi]) => k.ten!.endsWith(cuoi)), `${k.ten} không khớp ${h1.map((x) => x[2])}`).toBe(true);
    // Trang có vài tên khác nhau tuỳ tình huống thì khung chờ không được đoán.
    expect(new Set(h1.map((x) => x[2])).size).toBe(1);
  });

  it("đọc đúng khoá từ địa chỉ, kể cả tiếng Anh và địa chỉ lạ", () => {
    const ma = "00000000-0000-4000-8000-000000000901";
    expect(khoaTrang("/s/truong-a")).toBe("s");
    expect(khoaTrang(`/en/a/truong-a/hoc-ky/${ma}/phan-bo`)).toBe("a/hoc-ky/*/phan-bo");
    expect(khoaTrang(`/t/truong-a/diem-danh/${ma}?ngay=2026-12-24`)).toBe("t/diem-danh/*");
    expect(khoaTrang("/hoi-dap")).toBe("");
    expect(khungCua("a/khong-co")).toEqual({ hinh: "chu" });
  });

  it("hai trang kết quả dùng một hình chung, không hé lộ kết quả", () => {
    expect(KHUNG["s/ket-qua"].hinh).toBe("ketQua");
    expect(KHUNG["s/vong-2"].hinh).toBe("ketQua");
  });

  it("nơi nào có trang con thì có loading.tsx, để chuyển giữa các trang con cũng thấy khung chờ", () => {
    for (const p of trangCong) {
      if (/\[org\]\/page\.tsx$/.test(p)) continue; // trang gốc của cổng: khung chờ ở chính [org]
      const cha = join(p, "../..");
      expect(existsSync(join(cha, "loading.tsx")), relative(GOC, cha)).toBe(true);
    }
  });

  it("không đặt loading.tsx ở gốc: địa chỉ sai phải trả về 404 thật", () => {
    expect(existsSync(join(GOC, "loading.tsx"))).toBe(false);
    expect(existsSync(join(GOC, "[...rest]/loading.tsx"))).toBe(false);
  });
});

describe("PX29: soát đồng ý vẫn đứng trước nội dung (A5)", () => {
  const khung = doc("src/components/trang/KhungCong.tsx");
  it("nội dung nằm trong phần chờ soát, khung chờ không nhận nội dung", () => {
    expect(khung).toMatch(/await chanChuaDongY\(locale\);\s*return children;/);
    expect(khung).toMatch(/<DaDongY[^>]*>[\s\S]*\{children\}[\s\S]*<\/DaDongY>/);
    expect(/fallback=\{<>(.*?)<\/>\}/.exec(khung)?.[1]).not.toContain("children");
  });
  it.each(["s/[org]", "t/[org]", "a/[org]", "super"])("%s đi qua khung chung", (c) => {
    const l = readFileSync(join(GOC, c, "layout.tsx"), "utf8");
    expect(l).toMatch(/<KhungCong [^>]*>[\s\S]*\{children\}[\s\S]*<\/KhungCong>/);
  });
});

describe("PX29: cách khung chờ chuyển động và báo", () => {
  const css = doc("src/components/trang/KhungCho.css").replace(/\/\*[\s\S]*?\*\//g, "");
  it("nhịp mờ ba lần rồi đứng yên, chỉ khi cho phép chuyển động; không vòng lặp vô hạn, không dải sáng", () => {
    const cho = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference)"));
    expect(cho).toMatch(/skel-nhip 1\.6s [^;]*\b3;/);
    for (const c of [css, doc("src/app/motion.css")]) expect(c).not.toMatch(/skel[^;{}]*infinite|--sheen/);
  });
  it("vạch ẩn với trình đọc màn hình, có một lời báo và lối tải lại", () => {
    const k = doc("src/components/trang/KhungCho.tsx");
    expect(k).toContain('role="status"');
    expect(k).toContain('aria-busy="true"');
    expect(k).toContain('<a href="">');
  });
});

describe("PX29: liên kết trong app không nạp lại cả trang", () => {
  it("chỉ còn thẻ <a> cho mỏ neo, tệp tải về, /api và trang lỗi", () => {
    const loi: string[] = [];
    for (const g of ["src/app", "src/components"]) {
      const duyet = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) duyet(p); else if (f.endsWith(".tsx")) {
        for (const m of readFileSync(p, "utf8").matchAll(/<a\s[^\n]*?(?:hrefCong|hrefTuKiem|cong)\(/g)) loi.push(`${relative(join(__dirname, ".."), p)}: ${m[0].slice(0, 80)}`);
      } } };
      duyet(join(__dirname, "..", g));
    }
    expect(loi).toEqual([]);
  });
});

describe("PX29: trang cũng chờ soát đồng ý trước khi đọc dữ liệu", () => {
  it("requirePortal chờ chung lần soát với khung cổng, và mọi trang trong cổng soát trước khi đọc dữ liệu", () => {
    expect(doc("src/lib/auth/guard.ts")).toMatch(/await Promise\.all\(\[currentUser\(\), chanChuaDongY\(locale\)\]\)/);
    expect(doc("src/lib/dong_y/chan.ts")).toMatch(/export const chanChuaDongY = cache\(/);
    for (const p of trangCong) {
      const than = readFileSync(p, "utf8").split("export default async function Page")[1] ?? "";
      const [gac, docDl] = [than.search(/await (?:requirePortal|chanChuaDongY)\(/), than.search(/await layPhien\(|\.rest\b/)];
      expect(gac, relative(GOC, p)).toBeGreaterThan(-1);
      if (docDl > -1) expect(gac, relative(GOC, p)).toBeLessThan(docDl);
    }
  });
});
