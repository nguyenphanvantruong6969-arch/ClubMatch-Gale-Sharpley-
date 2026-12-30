import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { mocMoi } from "@/lib/giao_dien/moc_moi";

/** NM14 (Truong, 2026-12-30): bấm nút thấy phản hồi vui, tiến độ đi tới thì như vừa đạt được một việc. */
describe("NM14", () => {
  it("chỉ mốc vừa hoàn thành mới có hiệu ứng; lần xem đầu và khi lùi thì không", () => {
    expect(mocMoi(null, 2)).toEqual([]);
    expect(mocMoi(1, 3)).toEqual([1, 2]);
    expect(mocMoi(3, 3)).toEqual([]);
    expect(mocMoi(3, 1)).toEqual([]);
  });
  it("gắn một lần cho cả trang, và đứng yên khi người dùng tắt chuyển động", () => {
    expect(readFileSync("src/app/[locale]/layout.tsx", "utf8")).toContain("<PhanHoiVui />");
    expect(readFileSync("src/components/PhanHoiVui.tsx", "utf8")).toContain("prefers-reduced-motion");
  });
  it("tab chọn ngày và menu quản trị cũng có vạch trượt", () => {
    expect(readFileSync("src/components/dang_ky/DangKyForm.tsx", "utf8")).toContain("<VachTab />");
    expect(readFileSync("src/components/MucQuanTri.tsx", "utf8")).toContain("<VachTab doc />");
  });
});
