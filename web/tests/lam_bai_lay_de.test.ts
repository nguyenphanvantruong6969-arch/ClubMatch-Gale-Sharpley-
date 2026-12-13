import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { idLuotHienTai } from "../src/lib/lam_bai/trang_thai";

describe("idLuotHienTai: lay-de luôn mang mã lượt đang giữ (FIX L3-1)", () => {
  it("vừa bấm Bắt đầu trong lần vào này: luot của trang là null, lượt trong bộ nhớ thắng", () => {
    expect(idLuotHienTai({ attempt_id: "moi" }, null)).toBe("moi");
  });
  it("mất phản hồi luu-cau rồi da_tra_loi: lay-de gửi mã lượt hiện tại, không phải {}", () => {
    expect({ attempt: idLuotHienTai({ attempt_id: "dang-lam" }, null) }).toEqual({ attempt: "dang-lam" });
  });
  it("làm lại: lượt 2 trong bộ nhớ thắng lượt 1 đã nộp lúc dựng trang", () => {
    expect(idLuotHienTai({ attempt_id: "luot-2" }, { id: "luot-1" })).toBe("luot-2");
  });
  it("vào lại trang giữa chừng (chưa có đề): dùng lượt của trang", () => {
    expect(idLuotHienTai(null, { id: "luot-1" })).toBe("luot-1");
    expect(idLuotHienTai(null, null)).toBeUndefined();
  });
  it("LamBai.tsx dùng helper trong taiDe, xóa cờ mất mạng và hiện nhắc nhanh ở màn xác nhận", () => {
    const src = readFileSync(new URL("../src/components/lam_bai/LamBai.tsx", import.meta.url), "utf-8");
    expect(src).toContain('goi<DeThi>("lay-de", { attempt: idLuotHienTai(deRef.current, luot) })');
    expect(src).not.toContain("attempt: luot?.id");
    const xacNhan = src.slice(src.indexOf('if (man === "xacNhan")'), src.indexOf("if (!cau) return null;"));
    expect(xacNhan).toContain("nhacNhanh");
  });
});
