import { describe, expect, it } from "vitest";
import { goiYSlug, kiemDon } from "../src/lib/truong/dang_ky";

const DON = { ten: "THPT Chu Văn An", slug: "thpt-cva", tinh: "Hà Nội", chucVu: "Hiệu phó", soHs: 900, ghiChu: "" };

describe("D7 đăng ký trường", () => {
  it("gợi ý đường dẫn bỏ dấu tiếng Việt", () => {
    expect(goiYSlug("THPT Chu Văn An")).toBe("thpt-chu-van-an");
    expect(goiYSlug("Trường Đại học  Đà Nẵng!")).toBe("truong-dai-hoc-da-nang");
    expect(goiYSlug("  ")).toBe("");
    expect(goiYSlug("a")).toBe("");
    expect(goiYSlug("x".repeat(60))).toHaveLength(40);
  });
  it("kiểm sơ bộ cùng giới hạn với bảng", () => {
    expect(kiemDon(DON)).toBeNull();
    expect(kiemDon({ ...DON, ten: "AB" })).toBe("du_lieu_sai");
    expect(kiemDon({ ...DON, soHs: 0 })).toBe("du_lieu_sai");
    expect(kiemDon({ ...DON, soHs: 1.5 })).toBe("du_lieu_sai");
    expect(kiemDon({ ...DON, ghiChu: "x".repeat(1001) })).toBe("du_lieu_sai");
    expect(kiemDon({ ...DON, slug: "-sai" })).toBe("slug_sai");
    expect(kiemDon({ ...DON, slug: "THPT-CVA" })).toBeNull();
  });
});
