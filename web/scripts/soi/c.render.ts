/** Cảnh soi các trang giáo viên và trang dùng chung với admin (dữ liệu MÔ PHỎNG), nhóm C. */
import { expect, it, vi } from "vitest";
import { canhC } from "./c.du_lieu";
import { ve } from "./khung";

vi.mock("@/lib/db/admin", () => ({
  sqlDichVu: () => async (_q: string, [ids]: [string[]]) => ids.map((id) => ({ question_id: id, answer_key: id.endsWith("0") ? { value: 3, tolerance: 0 } : { choice: 1 } })),
}));

it("dựng các cảnh nhóm C", async () => {
  for (const c of canhC) {
    c.dat();
    expect((await ve(c.ten, c.trang)).length, c.ten).toBeGreaterThan(100);
  }
});
