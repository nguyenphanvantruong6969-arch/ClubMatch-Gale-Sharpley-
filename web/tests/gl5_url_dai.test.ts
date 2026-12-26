/**
 * GL5: Data API của Neon trả 431 khi địa chỉ (cùng header) quá khoảng 16 KB (đo 25/12/2026, yêu cầu không đăng nhập).
 * `user_id=in.(...)` cho mọi học sinh vượt mốc từ khoảng 400 em, nên đọc dữ liệu để xếp / xuất Sổ nhập phải chia nhỏ. Dữ liệu MÔ PHỎNG.
 */
import { describe, expect, it, vi } from "vitest";
import { chonTheoDanhSach, Rest } from "../src/lib/db/rest";
import { docChiTiet, docNguonXuat, type HocKy } from "../src/lib/hoc_ky/du_lieu";

vi.mock("server-only", () => ({}));

const TRAN = 12_000; // chừa chỗ cho header Authorization (JWT) trong mốc 16 KB
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const HK: HocKy = { id: uuid(1), org_id: uuid(2), name: "HK", phase: "CLOSED", opens_at: null, closes_at: null, copied_from: null };
const HS = Array.from({ length: 800 }, (_, i) => ({ id: uuid(1000 + i), user_id: uuid(5000 + i), student_code: `S${i}`, class_name: "10A", status: "active" }));
const GV = Array.from({ length: 450 }, (_, i) => ({ user_id: uuid(9000 + i) }));

function may() {
  let dai = 0;
  const goi = (async (u: string | URL | Request) => {
    const url = String(u);
    dai = Math.max(dai, url.length);
    if (url.length > TRAN) return new Response("", { status: 431 });
    const { pathname, searchParams: q } = new URL(url);
    const bang = pathname.split("/").pop();
    let ra: unknown = [];
    if (bang === "profile") ra = q.get("user_id")!.slice(4, -1).split(",").map((id) => ({ user_id: id, full_name: `Tên ${id.slice(-4)}` }));
    if (bang === "membership") ra = q.get("role") === "eq.club_staff" ? GV : HS;
    return Response.json(ra);
  }) as typeof fetch;
  return { rest: new Rest({ url: "https://x.example/neondb" }, "t", goi), dai: () => dai };
}

describe("GL5: trường 800 học sinh không làm địa chỉ quá dài", () => {
  it("đọc dữ liệu xếp: đủ tên của cả 800 em", async () => {
    const m = may();
    const r = await docNguonXuat(m.rest, HK);
    expect(r.ok, JSON.stringify(r.errors)).toBe(true);
    expect(r.data!.ten.size).toBe(800);
    expect(r.data!.ten.get(HS[799].user_id)).toBe(`Tên ${HS[799].user_id.slice(-4)}`);
    expect(m.dai()).toBeLessThanOrEqual(TRAN);
  });

  it("trang học kỳ: đủ tên giáo viên phụ trách", async () => {
    const m = may();
    const r = await docChiTiet(m.rest, HK);
    expect(r.ok, JSON.stringify(r.errors)).toBe(true);
    expect(r.data!.giaoVien).toHaveLength(450);
    expect(r.data!.giaoVien.every((g) => g.name.startsWith("Tên "))).toBe(true);
    expect(m.dai()).toBeLessThanOrEqual(TRAN);
  });

  it("một phần lỗi thì cả lần đọc lỗi, không trả thiếu dòng", async () => {
    let n = 0;
    const goi = (async () => (++n === 2 ? new Response("", { status: 431 }) : Response.json([{ user_id: "a" }]))) as typeof fetch;
    const rest = new Rest({ url: "https://x.example/neondb" }, "t", goi);
    const r = await chonTheoDanhSach(rest, "profile", "user_id", GV.map((g) => g.user_id), "select=user_id");
    expect(r.ok).toBe(false);
    expect(r.data).toBeNull();
  });
});
