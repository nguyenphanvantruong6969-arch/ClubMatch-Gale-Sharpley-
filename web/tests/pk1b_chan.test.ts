/** PK1 lô 2: tiêu đề bằng chứng đi theo mọi lời gọi mang token; đường dùng vai máy chủ nằm trong danh sách đã soát. */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const phien = vi.hoisted(() => ({ cookie: undefined as string | undefined }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (phien.cookie ? { value: phien.cookie } : undefined), getAll: () => [] }) }));
vi.mock("@neon/auth/next/server", () => ({ createNeonAuth: () => ({}) }));

import { maLoiTuHttp, Rest } from "@/lib/db/rest";
import { bangChung } from "@/lib/passkey/bi_mat";

const BI_MAT = "s".repeat(32);
beforeEach(() => {
  vi.stubEnv("NEON_AUTH_BASE_URL", "https://vi-du.test/auth");
  vi.stubEnv("NEON_AUTH_COOKIE_SECRET", BI_MAT);
  vi.stubEnv("PASSKEY_BAT", "");
  phien.cookie = undefined;
});

async function goiVa(): Promise<Record<string, string>> {
  const goi = vi.fn(async () => new Response("[]"));
  await new Rest({ url: "https://x.test/neondb" }, "tok", goi as never).select("term");
  return (goi.mock.calls[0] as unknown as [string, { headers: Record<string, string> }])[1].headers;
}

describe("PK1: tiêu đề bằng chứng", () => {
  it("không có phiên thì không thêm gì", async () => {
    expect(await goiVa()).toEqual({ Authorization: "Bearer tok", "Content-Type": "application/json" });
  });
  it("có phiên thì gắn, kể cả khi PASSKEY_BAT tắt: việc đòi do CSDL quyết", async () => {
    phien.cookie = "token.chu-ky";
    expect((await goiVa())["x-cm-buoc-hai"]).toBe(bangChung("token.chu-ky", BI_MAT));
  });
  it("lời từ chối của CSDL thành một mã riêng", () => {
    expect(maLoiTuHttp(403, { code: "PT403", message: "can_buoc_hai" })).toBe("can_buoc_hai");
    expect(maLoiTuHttp(403, { code: "42501" })).toBe("khong_du_quyen");
  });
});

/**
 * Vai máy chủ bỏ qua app.uid(), nên mỗi nơi dùng phải tự hỏi quyền bằng token của người gọi (hoặc không làm gì thay người
 * dùng). Thêm nơi mới: soát bước hai rồi ghi vào đây.
 */
const DA_SOAT = [
  "app/[locale]/vao/actions.ts", // chưa đăng nhập
  "app/api/cron/thong-bao/route.ts", // việc theo lịch
  "app/api/ma-dang-nhap/phat/route.ts", // hỏi has_role bằng token trước
  "lib/db/admin.ts",
  "lib/media/kho.ts", // sau duocTaiLen (token)
  "lib/passkey/phien.ts", // chính bước hai
  "lib/phan_bo/chay.ts", // sau rpc term_admin (token)
  "lib/phan_bo/chay_vong2.ts", // sau rpc term_admin (token)
  "lib/phan_bo/tu_kiem_doc.ts", // trang công khai
  "lib/thu_thach/dich_vu.ts", // trang và đường xuất hỏi challenge_manage, RLS bằng token trước
];
describe("PK1: nơi dùng vai máy chủ", () => {
  it("đúng danh sách đã soát", () => {
    const tep = (d: string): string[] => readdirSync(d).flatMap((x) => (statSync(join(d, x)).isDirectory() ? tep(join(d, x)) : [join(d, x)]));
    const thay = tep("src").filter((f) => /\bsqlDichVu\b/.test(readFileSync(f, "utf8"))).map((f) => f.slice(4)).sort();
    expect(thay).toEqual(DA_SOAT);
  });
});
