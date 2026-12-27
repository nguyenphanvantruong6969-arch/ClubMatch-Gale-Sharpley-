import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";

describe("BT18: hộp báo cho nhân viên trường", () => {
  it("thiếu cấu hình phát mã thì nói việc cần làm, không nêu tên biến của máy chủ", () => {
    for (const m of [vi, en]) {
      expect(m.maDangNhap.chuaCauHinh).toContain("ClubMatch");
      expect(m.maDangNhap.chuaCauHinh).not.toMatch(/[A-Z]+_[A-Z_]+/);
    }
  });
  it("hộp báo đứng đầu cột phụ có mép trên bằng thẻ chính", () => {
    expect(readFileSync("src/app/globals.css", "utf8")).toContain(".hai-cot > .cot-phu:has(> .notice:first-child) { padding-block-start: 0; }");
  });
});
