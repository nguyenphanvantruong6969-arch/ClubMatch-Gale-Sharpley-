import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TONG_MS, khungTruot } from "@/lib/giao_dien/vach_tab";

/** NM13 (Truong, 2026-12-30): vạch tab trượt, đầu đi trước, đuôi theo sau. Mỗi vị trí là [mép trái, mép phải] theo px. */
describe("NM13: vạch tab trượt", () => {
  const trai: [number, number] = [0, 100], phai: [number, number] = [150, 300];
  it("bắt đầu ở mục cũ và dừng đúng mục mới", () => {
    const k = khungTruot(trai, phai);
    expect(k[0]).toEqual(trai);
    expect(k.at(-1)).toEqual(phai);
    expect(TONG_MS).toBeLessThanOrEqual(400);
  });
  it("sang phải thì mép phải đi trước, sang trái thì mép trái đi trước", () => {
    for (const [tu, den, dau] of [[trai, phai, 1], [phai, trai, 0]] as const) {
      const giua = khungTruot(tu, den)[5];
      const phan = (i: number) => (giua[i] - tu[i]) / (den[i] - tu[i]);
      expect(phan(dau)).toBeGreaterThan(phan(1 - dau) + 0.2);
    }
  });
  it("mọi thanh tab có vạch, và người tắt chuyển động không thấy trượt", () => {
    for (const p of ["src/components/PortalTabs.tsx", "src/components/danh_sach/DanhSachXepView.tsx", "src/app/[locale]/a/[org]/hoc-ky/[term]/vong-2/page.tsx"]) {
      expect(readFileSync(p, "utf8"), p).toContain("<VachTab />");
    }
    expect(readFileSync("src/components/VachTab.tsx", "utf8")).toContain("prefers-reduced-motion");
  });
});
