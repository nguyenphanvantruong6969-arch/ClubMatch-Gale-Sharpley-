import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// CI2: bản xem trước của nhánh làm việc không được dùng hết lượt dựng trong ngày của trang thật.
it("nhánh claude/* không tự dựng, main vẫn dựng", () => {
  const { git } = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  expect(git.deploymentEnabled["claude/**"]).toBe(false);
  expect(git.deploymentEnabled.main).not.toBe(false);
});
