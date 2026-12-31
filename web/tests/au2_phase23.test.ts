import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { phanTramChu } from "@/lib/phan_bo/cong_bang";
import { soSanhLop } from "@/lib/ten_lop";

/** AU2: Phase 2 và 3 của audit giao diện 30/12 (docs/audit_ui_2026-12-30). */
const doc = (p: string) => readFileSync(p, "utf8");
const TD = "src/app/[locale]/a/[org]/hoc-ky/[term]/tien-do/page.tsx";

describe("AU2: lớp sắp theo số", () => {
  it("10A2 đứng trước 10A10, khối 10 trước khối 11", () => {
    expect(["11A1", "10A10", "10A2", "10A1"].sort(soSanhLop)).toEqual(["10A1", "10A2", "10A10", "11A1"]);
  });
});

describe("AU2: trang Tiến độ", () => {
  it("ở điện thoại hai cột phụ xuống dưới tên lớp, cột tỉ lệ luôn thấy", () => {
    expect(doc(TD)).toContain('className="ten-phu chi-hep"');
    expect(doc(TD)).toContain('className="cot-so an-hep"');
  });
  it("nộp đủ thì không còn nút nhắc, chưa có lớp thì chỉ việc tiếp theo", () => {
    expect(doc(TD)).toContain("tienDo.duCa");
    expect(doc(TD)).toContain("tienDo.chuaCoLop");
  });
});

describe("AU2: chi tiết", () => {
  it("cột phần trăm trong bảng cùng một số chữ số thập phân", () => {
    expect(phanTramChu("vi", 74, 1)).toBe("74,0%");
    expect(phanTramChu("vi", 74)).toBe("74%");
  });
  it("nút thu gọn thanh bên có tooltip, dùng tên sẵn có (LG14)", () => {
    const s = doc("src/components/trang/KhungBen.tsx");
    expect(s).toContain('title={t("qtNhan")}');
  });
  it("chữ trên màn hình không còn dấu chấm giữa", () => {
    for (const p of ["messages/vi.json", "messages/en.json", "src/app/[locale]/layout.tsx", "src/app/global-error.tsx",
      "src/components/thong_bao_clb/ThongBaoClbCuaEm.tsx", "src/components/lam_bai/LamBai.tsx", "src/components/bang_lenh/BangLenh.tsx",
      "src/app/[locale]/s/[org]/page.tsx", "src/app/[locale]/s/[org]/phu-huynh/page.tsx", "src/app/[locale]/self-check/[term]/page.tsx"])
      expect(doc(p), p).not.toContain("\u00b7");
  });
});

describe("AU2: đăng nhập ở 320 px", () => {
  it("hộp Turnstile 300px không kéo rộng cả biểu mẫu, nên VI và EN đứng yên", () => {
    expect(doc("src/app/globals.css")).toMatch(/\.auth, \.auth-block \{ grid-template-columns: minmax\(0, 1fr\); \}/);
  });
});
