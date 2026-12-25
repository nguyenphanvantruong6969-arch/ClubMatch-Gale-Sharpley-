import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["tests/**/*.test.ts"],
    // next-intl nhập "next/server" không có đuôi tệp: để Vite xử lý thì mới chạy được proxy thật trong test (NN1).
    server: { deps: { inline: ["next-intl"] } },
  },
});
