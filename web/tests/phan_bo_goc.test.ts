import { describe, expect, it } from "vitest";
import { gocHamPython } from "../src/lib/phan_bo/goc";

describe("SUA-F1 S6: gốc hàm Python lấy từ môi trường, không từ header", () => {
  it("ưu tiên VERCEL_URL (cùng triển khai), luôn https", () => {
    expect(gocHamPython({ NODE_ENV: "production", VERCEL_URL: "clubmatch-abc.vercel.app", NEXT_PUBLIC_SITE_URL: "https://clubmatch.vn" })).toBe("https://clubmatch-abc.vercel.app");
  });
  it("không có VERCEL_URL thì dùng NEXT_PUBLIC_SITE_URL, chỉ lấy origin", () => {
    expect(gocHamPython({ NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "https://clubmatch.vn/vi/abc?x=1" })).toBe("https://clubmatch.vn");
  });
  it("production thiếu cấu hình thì đóng kín (null), kể cả khi trỏ http hay localhost", () => {
    expect(gocHamPython({ NODE_ENV: "production" })).toBeNull();
    expect(gocHamPython({ NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "http://clubmatch.vn" })).toBeNull();
    expect(gocHamPython({ NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "http://localhost:3000" })).toBeNull();
    expect(gocHamPython({ NODE_ENV: "production", VERCEL_URL: "localhost:3000" })).toBeNull();
  });
  it("giá trị hỏng hoặc có thông tin đăng nhập bị từ chối", () => {
    expect(gocHamPython({ NODE_ENV: "production", VERCEL_URL: "evil.com/x", NEXT_PUBLIC_SITE_URL: "https://u:p@a.vn" })).toBeNull();
    expect(gocHamPython({ NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "không phải url" })).toBeNull();
    expect(gocHamPython({ NODE_ENV: "production", VERCEL_URL: "a b.vercel.app" })).toBeNull();
  });
  it("dev: localhost, cổng PORT nếu hợp lệ", () => {
    expect(gocHamPython({ NODE_ENV: "development" })).toBe("http://localhost:3000");
    expect(gocHamPython({ NODE_ENV: "development", PORT: "4010" })).toBe("http://localhost:4010");
    expect(gocHamPython({ NODE_ENV: "development", PORT: "x" })).toBe("http://localhost:3000");
    expect(gocHamPython({ NODE_ENV: "development", NEXT_PUBLIC_SITE_URL: "http://localhost:3001" })).toBe("http://localhost:3001");
  });
});
