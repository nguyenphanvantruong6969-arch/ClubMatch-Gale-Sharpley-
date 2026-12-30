import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nguyenVongSau } from "@/lib/phan_bo/ket_qua";
import { tiLe } from "@/lib/ti_le";

/** AU1: Phase 1 của audit giao diện 30/12 (docs/audit_ui_2026-12-30). */
const doc = (p: string) => readFileSync(p, "utf8");

describe("AU1: một cách tính tỉ lệ cho mọi trang", () => {
  it("làm tròn xuống, chỉ đủ người mới ghi 100%", () => {
    expect(tiLe(12, 45).chu).toBe("26%");
    expect(tiLe(199, 200).chu).toBe("99%");
    expect(tiLe(200, 200).chu).toBe("100%");
  });
  it("có người nộp thì không ghi 0%, lớp rỗng thì 0%", () => {
    expect(tiLe(1, 300).chu).toBe("<1%");
    expect(tiLe(0, 36).chu).toBe("0%");
    expect(tiLe(0, 0)).toEqual({ rong: 0, pt: 0, chu: "0%" });
  });
  it("bề rộng thanh giữ số đúng", () => {
    expect(tiLe(315, 648).rong).toBeCloseTo(48.611, 2);
  });
});

describe("AU1: các lần xếp cộng đủ tổng", () => {
  it("nguyện vọng 4 trở đi là phần còn lại của bốn cột kia", () => {
    expect(nguyenVongSau({ so_dong: 824, nv1: 610, nv2_3: 150, tu_do_thay: 40, chua_xep: 3 })).toBe(21);
    expect(nguyenVongSau({ so_dong: 10, nv1: 10, nv2_3: 0, tu_do_thay: 0, chua_xep: 0 })).toBe(0);
  });
});

describe("AU1: điện thoại và danh sách", () => {
  it("ở màn hẹp nút nhắc đứng sau thanh tổng", () => {
    expect(doc("src/app/globals.css")).toMatch(/\.td-nhac \{ order: 1; flex-basis: 100%;/);
  });
  it("lớp chủ nhiệm: cùng thanh với các trang khác, danh sách không bị cắt", () => {
    const s = doc("src/app/[locale]/t/[org]/lop/page.tsx");
    expect(s).not.toContain("<meter");
    expect(s).toContain("seat-fill");
    expect(s).toContain("table-wrap bang-du");
  });
});
