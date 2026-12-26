// AV1 (ASVS 6.3.7): thư báo có cách đăng nhập mới.
import { describe, expect, it } from "vitest";
import { noiDungThu, type ThuCanGui } from "@/lib/thong_bao/email";
import { LOAI_BIET } from "@/lib/thong_bao/du_lieu";
import { nhomCua } from "@/lib/thong_bao/nhom";

const t: ThuCanGui = { id: "1", kind: "cach_dang_nhap_moi", email: "a@t.test", ten: "An", cach: "google", term_name: null, closes_at: null, org_slug: null, org_name: null };

describe("thư cách đăng nhập mới", () => {
  it("nêu cách đăng nhập và trang Phiên đang mở, không nói về phiếu đăng ký", () => {
    const n = noiDungThu(t, "https://x.test");
    expect(n.tieuDe).toBe("Tài khoản ClubMatch có thêm một cách đăng nhập");
    expect(n.van).toContain("Google");
    expect(n.van).toContain("https://x.test/phien-dang-nhap");
    expect(n.van).not.toContain("phiếu");
    expect(n.van).not.toContain("!");
    expect(n.van).toContain("chưa gỡ được cách đăng nhập đó");
    expect(n.html).toContain('href="https://x.test/phien-dang-nhap"');
  });
  it("tên lạ của nhà cung cấp không được chép vào thư", () => {
    expect(noiDungThu({ ...t, cach: "<b>x</b>" }, "https://x.test").van).not.toContain("<b>");
  });
  it("là thông báo quan trọng trong hộp thông báo", () => {
    expect(LOAI_BIET).toContain("cach_dang_nhap_moi");
    expect(nhomCua({ kind: "cach_dang_nhap_moi", read_at: null, created_at: "2026-12-20T00:00:00Z" }, Date.parse("2026-12-26T00:00:00Z"))).toBe("quanTrong");
  });
});
