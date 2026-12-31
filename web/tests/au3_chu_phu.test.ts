import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");

describe("AU3: số liệu chính nổi bật, đổi tab mượt, không còn câu phụ thừa", () => {
  it("số liệu chính của trang tiến độ và trang lớp dùng cỡ lớn", () => {
    expect(doc("src/app/[locale]/a/[org]/hoc-ky/[term]/tien-do/page.tsx")).toContain("figure-line so-chinh");
    expect(doc("src/app/[locale]/t/[org]/lop/page.tsx")).toContain("so-chinh");
    expect(doc("src/app/globals.css")).toMatch(/\.so-chinh \{ font-size: var\(--fs-headline/);
  });
  it("tab của cổng tải trước cả trang khi tỏ ý, dữ liệu tải trước không giữ quá 30 giây", () => {
    expect(doc("src/components/PortalTabs.tsx")).toMatch(/prefetch=\{true\}/);
    expect(doc("next.config.ts")).toMatch(/staleTimes: \{ static: 30 \}/);
  });
  it("không còn câu hứa thời gian đứng cạnh nút", () => {
    for (const p of ["src/app/[locale]/a/[org]/hoc-ky/[term]/phan-bo/page.tsx", "src/app/[locale]/a/[org]/hoc-ky/[term]/vong-2/page.tsx"]) expect(doc(p)).not.toContain("xepGhiChu");
  });
});

describe("AU3 đợt 2: một điều chỉ nói một lần", () => {
  it("cơ hội thứ hai chỉ còn liên kết", () => {
    expect(doc("src/app/[locale]/s/[org]/ket-qua/page.tsx")).not.toContain("doiClb.dangMo");
  });
});

describe("AU3 đợt 3: trang nhiều chữ", () => {
  const vi = JSON.parse(doc("messages/vi.json"));
  it("thông báo không kèm câu bảo mở trang, vì ngay dưới đã có liên kết", () => {
    expect(Object.values(vi.thongBao.loai).join(" ")).not.toContain("Mở trang kết quả");
  });
  it("trang tự kiểm nói ngắn", () => {
    for (const s of [vi.tuKiem.lede, vi.tuKiem.camKet.moTa, vi.tuKiem.chayLai.moTa]) expect(s.split(" ").length).toBeLessThanOrEqual(26);
  });
});

describe("AU3: trang tự kiểm không lặp chữ «lúc»", () => {
  it("thời điểm định dạng sẵn đã có «lúc», câu không thêm nữa", () => {
    expect(JSON.parse(doc("messages/vi.json")).tuKiem.camKet.moTa).not.toContain("lúc {luc}");
  });
});
