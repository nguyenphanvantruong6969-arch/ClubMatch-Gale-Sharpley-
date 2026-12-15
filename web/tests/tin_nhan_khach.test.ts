import { readFileSync, readdirSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { describe, expect, it } from "vitest";
import vi from "../messages/vi.json";
import { NS_CHUNG, NS_TRANG, chonTinNhan } from "@/i18n/tin_nhan_khach";

// UI11: trang chỉ gửi xuống trình duyệt các nhóm bản dịch client cần; không thành phần client nào thiếu nhóm của nó.
const SRC = join(__dirname, "..", "src");

function tep(d: string): string[] {
  return readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? tep(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
}

const TAT_CA = tep(SRC);
const CLIENT = TAT_CA.filter((f) => /^\s*["']use client["']/.test(readFileSync(f, "utf8")));
const nhomCua = (f: string) =>
  [...readFileSync(f, "utf8").matchAll(/useTranslations\(\s*"([^".]+)/g)].map((m) => m[1]);

describe("chonTinNhan", () => {
  it("chỉ giữ các nhóm được chọn, bỏ nhóm không có", () => {
    expect(chonTinNhan({ a: 1, b: 2, c: 3 }, ["a", "c", "z"])).toEqual({ a: 1, c: 3 });
  });

  it("gói chung nhỏ hơn nhiều so với cả tệp", () => {
    const chung = JSON.stringify(chonTinNhan(vi, NS_CHUNG)).length;
    expect(chung * 10).toBeLessThan(JSON.stringify(vi).length);
  });

  it("mọi nhóm khai báo đều có trong messages", () => {
    for (const ns of [...NS_CHUNG, ...Object.values(NS_TRANG).flat()]) expect(vi).toHaveProperty(ns);
  });
});

describe("thành phần client có đủ bản dịch", () => {
  it("layout không còn gửi cả tệp messages", () => {
    const layout = readFileSync(join(SRC, "app", "[locale]", "layout.tsx"), "utf8");
    expect(layout).not.toMatch(/<NextIntlClientProvider>/);
    expect(layout).toMatch(/chonTinNhan\(.*, NS_CHUNG\)/);
  });

  for (const f of CLIENT) {
    const nhom = nhomCua(f).filter((n) => !(NS_CHUNG as readonly string[]).includes(n));
    if (!nhom.length) continue;
    const ten = basename(f).replace(/\.tsx?$/, "");
    it(`${ten}: ${nhom.join(", ")}`, () => {
      const khoa = Object.entries(NS_TRANG).find(([, ns]) => nhom.every((n) => (ns as readonly string[]).includes(n)))?.[0];
      expect(khoa, `${ten} dùng nhóm chưa có trong NS_TRANG`).toBeDefined();
      // Mọi trang dùng thành phần này phải bọc nó trong <TinNhanKhach ns={NS_TRANG.<khoa>}>.
      const dung = TAT_CA.filter((p) => p.includes(`${join("src", "app")}`) && new RegExp(`<${ten}[\\s/>]`).test(readFileSync(p, "utf8")));
      for (const p of dung) {
        const ma = readFileSync(p, "utf8");
        // Thành phần con (ChiTietClb trong DangKyForm) không có trang riêng: bỏ qua ở đây, cha đã được kiểm.
        expect(ma, p).toContain(`<TinNhanKhach ns={NS_TRANG.${khoa}}>`);
      }
    });
  }
});
