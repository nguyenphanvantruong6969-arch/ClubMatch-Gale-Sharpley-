import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { expect, it } from "vitest";

// GL3: `clubmatch.vercel.app` là trang của người khác. Nếu nó là giá trị dự phòng thì khi thiếu NEXT_PUBLIC_SITE_URL,
// thư nhắc và phiếu mã đăng nhập sẽ dẫn học sinh sang trang đó.
const SRC = join(__dirname, "..", "src");
function* tep(d: string): Generator<string> {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) yield* tep(p);
    else yield p;
  }
}

it("mã nguồn không dẫn tới clubmatch.vercel.app", () => {
  // So đúng tên máy, không so chuỗi con của địa chỉ.
  const tenMay = (s: string) => [...s.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map((m) => m[1].toLowerCase());
  const sai = [...tep(SRC)].filter((p) => tenMay(readFileSync(p, "utf8")).some((h) => h === "clubmatch.vercel.app"));
  expect(sai.map((p) => relative(SRC, p))).toEqual([]);
});
