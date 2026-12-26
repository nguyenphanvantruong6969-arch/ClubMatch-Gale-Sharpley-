// GL4: trang Kết quả thử thách không được nói «đã qua giai đoạn chấm» khi học kỳ còn đang chuẩn bị.
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { khoaCham } from "../src/lib/thu_thach/cham_diem";
import { GIAI_DOAN } from "../src/lib/hoc_ky/giai_doan";

describe("thông báo khoá chấm theo giai đoạn", () => {
  it("trước khi mở đăng ký là «chưa đến», sau khi xem nhu cầu là «đã qua», ở giữa thì không báo", () => {
    expect(GIAI_DOAN.map((g) => khoaCham(g))).toEqual(
      ["khoaChuaDen", "khoaChuaDen", null, null, null, "khoaGiaiDoan", "khoaGiaiDoan", "khoaGiaiDoan", "khoaGiaiDoan", "khoaGiaiDoan"]);
  });
  it("có chữ cả hai ngôn ngữ", () => {
    for (const m of [vi, en]) expect(m.thuThach.kq.khoaChuaDen.length).toBeGreaterThan(20);
  });
});
