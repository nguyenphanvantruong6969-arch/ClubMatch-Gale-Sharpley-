import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { dienThamSo } from "../src/lib/thu_thach/cau_loi";

const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf-8");

describe("DT6, DT8, DT9: lỗi hiển thị tìm thấy khi diễn tập", () => {
  it("DT6: danh sách thử thách của học sinh ghi cả ngày đóng, không chỉ giờ", () => {
    const s = doc("src/app/[locale]/s/[org]/thu-thach/page.tsx");
    expect(s).toContain("ngayGioVn(thuThach.closes_at)");
    expect(s).not.toMatch(/\bgioVn\(/);
  });
  it("DT8: câu lỗi nhập điểm được điền số dòng lỗi; thiếu tham số thì giữ nguyên chỗ trống", () => {
    expect(dienThamSo("Tệp có {so_loi} dòng lỗi.", { so_loi: 3 })).toBe("Tệp có 3 dòng lỗi.");
    expect(dienThamSo("Tệp có {so_loi} dòng lỗi.", {})).toBe("Tệp có {so_loi} dòng lỗi.");
    expect(doc("src/app/[locale]/t/[org]/thu-thach/[club]/ket-qua/page.tsx")).toContain("hl.raw(`loi.${k}`");
  });
  it("DT9: khung bảng giữ nhãn ẩn bên trong, không làm trang tràn ngang trên điện thoại", () => {
    expect(/\.table-wrap \{([^}]*)\}/.exec(doc("src/app/globals.css"))![1]).toMatch(/position: relative/);
  });
});
