/** SV3: vòng 2 không nói «đã lưu» khi ô chọn đã khác danh sách máy chủ giữ. */
import { describe, expect, it } from "vitest";
import { khacDaLuu } from "../src/lib/phan_bo/vong2_da_luu";

describe("SV3: so ô chọn với danh sách đã lưu", () => {
  it("giống nhau, kể cả còn ô trống", () => {
    expect(khacDaLuu(["a", "b", ""], ["a", "b"])).toBe(false);
    expect(khacDaLuu(["", "a"], ["a"])).toBe(false);
  });
  it("khác khi đổi, đổi thứ tự, thêm hoặc bỏ", () => {
    for (const chon of [["c"], ["b", "a"], ["a", "b", "c"], ["a"], [""]]) expect(khacDaLuu(chon, ["a", "b"])).toBe(true);
  });
});
