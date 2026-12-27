import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@neon/auth/next/server", () => ({ createNeonAuth: () => null }));
const { cookieNeonAuth, headerVua, TOI_DA_HEADER } = await import("../src/lib/bao_mat/header_ra");
const { trangThaiPhien } = await import("../src/lib/auth/trang_thai_phien");
const { COOKIE_PHIEN } = await import("../src/lib/auth/neon");
const { csv } = await import("../src/lib/phan_bo/goi_y_chi_tieu");
const { taoXlsx } = await import("../src/lib/xuat/xlsx");
const { thoat } = await import("../src/lib/lich/ics");
const { noiDungThu } = await import("../src/lib/thong_bao/email");
afterEach(() => vi.restoreAllMocks());

const XAU = '=HYPERLINK("x")<script>&\r\nBcc: a@b.vn\u0001';
const thu = (them: object) => noiDungThu({ kind: "nhac_han_6h", email: "a@b.vn", closes_at: null, org_slug: "a/../b", term_name: XAU, org_name: XAU, ten: XAU, ...them } as never, "https://site");

describe("AV1: mỗi đích xuất làm sạch dữ liệu theo ngữ cảnh của nó (ASVS 1.3.3)", () => {
  it("thư: HTML được thoát; tiêu đề và tên không còn ký tự điều khiển; slug lạ không vào liên kết", () => {
    const t = thu({});
    expect(t.html).not.toContain("<script>");
    expect(t.tieuDe).not.toMatch(/[\u0000-\u001f\u007f]/);
    expect(t.html).toContain('href="https://site"');
  });
  it("CSV và Excel: chữ mở công thức có dấu nháy đơn, XML được thoát, ô không quá giới hạn của Excel", () => {
    expect(csv([["=1+1"]])).toContain("'=1+1");
    const x = new TextDecoder().decode(taoXlsx([{ ten: "a", dong: [["=1+1", "<a>", "y".repeat(40_000)]] }]));
    expect(x).toContain("'=1+1");
    expect(x).toContain("&lt;a&gt;");
    expect(x).not.toContain("y".repeat(32_768));
  });
  it("lịch: xuống dòng và dấu phân cách được thoát, ký tự điều khiển bị bỏ", () => {
    expect(thoat("a\r\nEND:VEVENT;,\u0001")).toBe("a\\nEND:VEVENT\\;\\,");
  });
});

describe("AV1: header do ứng dụng gửi đi có trần (ASVS 4.2.5)", () => {
  it("cookie vừa thì chỉ chuyển cookie Neon Auth; quá trần thì không gửi và ghi một sự kiện", () => {
    const g = vi.spyOn(console, "log").mockImplementation(() => {});
    expect(cookieNeonAuth([{ name: "__Secure-neon-auth.session_token", value: "a" }, { name: "khac", value: "b" }])).toBe("__Secure-neon-auth.session_token=a");
    expect(g).not.toHaveBeenCalled();
    expect(cookieNeonAuth([{ name: "__Secure-neon-auth.x", value: "a".repeat(TOI_DA_HEADER) }])).toBeNull();
    expect(JSON.parse(String(g.mock.calls[0][0]))).toMatchObject({ su_kien: "loi_kiem_soat", ly_do: "header_qua_dai" });
    expect(headerVua("é".repeat(TOI_DA_HEADER / 2 + 1))).toBe(false);
  });
  it("kiểm phiên với cookie quá dài không gọi dịch vụ", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const goi = vi.fn();
    const env = { NEON_AUTH_BASE_URL: "https://a.test/auth", NEON_AUTH_COOKIE_SECRET: "s".repeat(40) };
    expect(await trangThaiPhien([{ name: COOKIE_PHIEN, value: "a".repeat(TOI_DA_HEADER) }], env, goi as never)).toBe("khong_ro");
    expect(goi).not.toHaveBeenCalled();
  });
});
