import { describe, expect, it, vi } from "vitest";
import { khoaNoiDung, nhanSo, thamSoNoiDung } from "../src/lib/thong_bao/du_lieu";
import { cauHinhThu, dungBiMat, guiHangLoat, noiDungThu, thoatHtml, tranNgay, type ThuCanGui } from "../src/lib/thong_bao/email";

const THU: ThuCanGui = {
  id: "00000000-0000-0000-0000-000000000001", kind: "nhac_han_6h", email: "hs@truong.edu.vn", ten: "Lan <b>",
  term_name: "HK2 <script>", closes_at: "2026-12-20T10:00:00Z", org_slug: "thpt-a", org_name: "THPT A",
};
const CFG = { khoa: "k".repeat(20), guiTu: "no-reply@clubmatch.test", tenGui: "ClubMatch", trangChu: "https://x.test" };

describe("B2 thông báo trong ứng dụng", () => {
  it("loại lạ dùng câu chung, số trên chuông có trần 99+", () => {
    expect(khoaNoiDung("nhac_han_6h")).toBe("nhac_han_6h");
    expect(khoaNoiDung("la")).toBe("khac");
    expect([nhanSo(0), nhanSo(3), nhanSo(120), nhanSo(Number.NaN)]).toEqual(["", "3", "99+", ""]);
  });
  it("tham số: lần lưu hợp lệ, tên học kỳ bị cắt", () => {
    expect(thamSoNoiDung({ payload: { version: 3 }, term_name: "HK1" })).toEqual({ hocKy: "HK1", lan: 3 });
    expect(thamSoNoiDung({ payload: { version: "x" }, term_name: null })).toEqual({ hocKy: "", lan: 1 });
    expect(thamSoNoiDung({ payload: {}, term_name: "a".repeat(300) }).hocKy).toHaveLength(120);
  });
});

describe("B2 thư nhắc", () => {
  it("hạn mức ngày mặc định 100, không vượt 100 (chừa 200 thư Brevo cho mã đăng nhập), hạ được, không âm", () => {
    expect(tranNgay({})).toBe(100);
    expect(tranNgay({ EMAIL_THONG_BAO_TOI_DA: "1000" })).toBe(100);
    expect(tranNgay({ EMAIL_THONG_BAO_TOI_DA: "250" })).toBe(100);
    expect(tranNgay({ EMAIL_THONG_BAO_TOI_DA: "40" })).toBe(40);
    expect(tranNgay({ EMAIL_THONG_BAO_TOI_DA: "-5" })).toBe(0);
    expect(tranNgay({ EMAIL_THONG_BAO_TOI_DA: "abc" })).toBe(100);
  });
  it("thiếu cấu hình thì chỉ trả TÊN biến thiếu", () => {
    expect(cauHinhThu({})).toEqual({ ok: false, thieu: ["BREVO_API_KEY", "EMAIL_GUI_TU"] });
    expect(cauHinhThu({ BREVO_API_KEY: "abc", EMAIL_GUI_TU: "sai" })).toEqual({ ok: false, thieu: ["EMAIL_GUI_TU"] });
    const ok = cauHinhThu({ BREVO_API_KEY: "abc", EMAIL_GUI_TU: "a@b.vn", NEXT_PUBLIC_SITE_URL: "https://s.vn/" });
    expect(ok.ok && ok.cfg.trangChu).toBe("https://s.vn");
  });
  it("bí mật cron: thiếu, ngắn hoặc sai đều bị từ chối", () => {
    const bm = "b".repeat(32);
    expect(dungBiMat(`Bearer ${bm}`, bm)).toBe(true);
    expect(dungBiMat(`Bearer ${bm}x`, bm)).toBe(false);
    expect(dungBiMat(null, bm)).toBe(false);
    expect(dungBiMat("Bearer short", "short")).toBe(false);
    expect(dungBiMat("Bearer ", undefined)).toBe(false);
  });
  it("nội dung thư thoát HTML và chỉ dẫn về cổng học sinh", () => {
    const nd = noiDungThu(THU, "https://x.test");
    expect(nd.tieuDe).toContain("6 giờ");
    expect(nd.html).not.toContain("<script>");
    expect(nd.html).toContain("&lt;script&gt;");
    expect(nd.html).toContain('href="https://x.test/s/thpt-a"');
    expect(nd.van).toContain("Chào Lan <b>,");
    expect(noiDungThu({ ...THU, org_slug: "../evil", kind: "nhac_han_48h" }, "https://x.test").van).toContain("Nộp phiếu tại: https://x.test\n");
    expect(thoatHtml(`"'&`)).toBe("&quot;&#39;&amp;");
  });
  it("gửi theo đợt, trả id hỏng để trả lại hạn mức", async () => {
    const f = vi.fn(async (_u: RequestInfo | URL, init?: RequestInit) => {
      const b = JSON.parse(String(init?.body)) as { to: { email: string }[] };
      return new Response("{}", { status: b.to[0].email.startsWith("hong") ? 500 : 201 });
    });
    const thu = [THU, { ...THU, id: "2", email: "hong@x.vn" }, { ...THU, id: "3", email: "khong-phai-email" }];
    const kq = await guiHangLoat(f as unknown as typeof fetch, CFG, thu, 2);
    expect(kq).toEqual({ daGui: 1, hong: ["2", "3"] });
    expect(f).toHaveBeenCalledTimes(2);                    // email sai không gọi Brevo
    const init = f.mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>)["api-key"]).toBe(CFG.khoa);
  });
  it("lỗi mạng không ném ra ngoài", async () => {
    const f = vi.fn(async () => { throw new Error("mang"); });
    expect(await guiHangLoat(f as unknown as typeof fetch, CFG, [THU])).toEqual({ daGui: 0, hong: [THU.id] });
  });
});
