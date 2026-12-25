import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { boMaMoi, chuanHoaMaMoi, hienMaMoi, trangThaiGo } from "../src/lib/thanh_vien/ma_moi";
import { chuanHoaMaMoi as quaDuLieu } from "../src/lib/thanh_vien/du_lieu";

describe("UX16 ô nhập mã mời", () => {
  it("giữ luật cũ: 10 chữ/số, gõ thường hay có cách vẫn nhận", () => {
    expect(chuanHoaMaMoi("abcde 12345")).toBe("ABCDE12345");
    expect(chuanHoaMaMoi("ABCDE1234")).toBeNull();
    expect(chuanHoaMaMoi("ABCDE123456")).toBeNull();
    expect(quaDuLieu).toBe(chuanHoaMaMoi);
  });
  it("nhận thêm gạch và cả đường dẫn dán từ tin nhắn", () => {
    expect(chuanHoaMaMoi("ABCDE-12345")).toBe("ABCDE12345");
    expect(chuanHoaMaMoi("https://clubmatch.vn/vi/join?ma=abcde12345")).toBe("ABCDE12345");
    expect(chuanHoaMaMoi("Mã của em: https://x.vn/join?ma=ABCDE12345&utm=zalo")).toBe("ABCDE12345");
    expect(chuanHoaMaMoi("https://x.vn/join?ma=%zz")).toBeNull();
  });
  it("trạng thái lúc gõ", () => {
    expect(trangThaiGo("")).toBe("rong");
    expect(trangThaiGo("abc")).toBe("dang_go");
    expect(trangThaiGo("abcde12345")).toBe("du");
    expect(trangThaiGo("abcde123456")).toBe("thua");
    expect(trangThaiGo("abc@")).toBe("ky_tu_la");
    expect(boMaMoi(" ab-c ")).toBe("ABC");
    expect(hienMaMoi("abcde12345")).toBe("ABCDE 12345");
  });
  it("trang tham gia dùng ô mới, nút tắt khi chưa đủ, có thông báo trực tiếp; đủ hai ngôn ngữ", () => {
    const o = readFileSync("src/components/thanh_vien/OMaMoi.tsx", "utf8");
    expect(o).toContain('disabled={tt !== "du"}');
    expect(o).toContain('aria-live="polite"');
    const trang = readFileSync("src/app/[locale]/join/page.tsx", "utf8");
    expect(trang).toContain("<OMaMoi");
    expect(trang).toContain('x.raw("dem")');
    for (const l of ["vi", "en"]) {
      const m = JSON.parse(readFileSync(`messages/${l}.json`, "utf8")).thamGia;
      for (const k of ["dem", "du", "kyTuLa", "thua"]) expect(typeof m[k]).toBe("string");
      expect(m.dem).toContain("{n}");
    }
  });
});
