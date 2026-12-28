import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// BT9: hai câu "đã nộp" và "chưa gửi" chung một ô. Bản ẩn giữ chỗ phải cùng độ đậm với bản hiện, nếu không câu sát mép
// xuống dòng khác nhau và tiêu đề nhảy 26px (lộ ra ở 360px vào một số ngày giờ nộp).
const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const css = doc("src/app/globals.css");
const dam = (lop: string) => new RegExp(`\\.${lop} \\{[^}]*font-weight: (\\d+)`).exec(css)?.[1];

describe("BT9: câu giữ chỗ của phiếu đăng ký", () => {
  it("bản ẩn của câu đã nộp đậm như .notice-ok", () => {
    expect(dam("notice-ok")).toBeTruthy();
    expect(dam("reg-tt-giu")).toBe(dam("notice-ok"));
  });
  it("bản ẩn của câu chưa gửi dùng .notice-td như bản hiện, và đậm như nó", () => {
    expect(dam("notice-td")).toBeTruthy();
    expect(dam("reg-tt-giu\\.notice-td")).toBe(dam("notice-td"));
    expect(doc("src/components/dang_ky/DangKyForm.tsx")).toContain('className={chuaGui ? "notice reg-tt-giu" : "notice notice-td reg-tt-giu"}');
  });
});
