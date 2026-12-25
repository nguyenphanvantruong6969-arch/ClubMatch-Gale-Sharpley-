// Soi giao diện mọi trang bằng dữ liệu GIẢ:
//   npx next build && rm -rf scripts/soi/out && npx vitest run --config scripts/soi/vitest.config.ts && node scripts/soi/chup.mjs scripts/soi/out
// Một trang: thêm tên tệp cảnh vào cuối lệnh vitest (vd. `diem_danh`). Đổi chỗ ra: SOI_OUT=<thư mục>.
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  root: fileURLToPath(new URL("../..", import.meta.url)),
  resolve: { alias: { "@": fileURLToPath(new URL("../../src", import.meta.url)) } },
  test: { include: ["scripts/soi/*.render.ts"], setupFiles: ["scripts/soi/thiet_lap.ts"], server: { deps: { inline: ["next-intl"] } } },
});
