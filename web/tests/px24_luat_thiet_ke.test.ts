import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";

const goc = join(__dirname, "..");
const doc = (p: string) => readFileSync(join(goc, p), "utf8");
const tep = (d: string, duoi: RegExp): string[] =>
  readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? tep(p, duoi) : duoi.test(f) ? [p] : [];
  });
const boChuThich = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const css = tep(join(goc, "src"), /\.css$/).map((p) => ({ ten: relative(goc, p), chu: boChuThich(readFileSync(p, "utf8")) }));
const tsx = tep(join(goc, "src"), /\.tsx$/).map((p) => ({ ten: relative(goc, p), chu: readFileSync(p, "utf8") }));

describe("PX24: luật thiết kế (DESIGN.md mục 8)", () => {
  it("luật được ghi ở DESIGN.md và CLAUDE.md nhắc đọc", () => {
    const md = doc("../DESIGN.md");
    const muc = md.slice(md.indexOf("## 8. Design Laws"));
    for (const l of ["Stable alignment", "Few colors", "Comfortable spacing", "Positive UX", "Answered means gone", "Few rounded squares", "Hick's Law", "Von Restorff"]) {
      expect(muc).toContain(l);
    }
    expect(doc("../CLAUDE.md")).toContain("`DESIGN.md` section 8");
  });

  it("góc gần vuông: --r-sm và --r-md không quá 4px", () => {
    const t = doc("src/app/tokens.css");
    for (const k of ["--r-sm", "--r-md"]) expect(Number(new RegExp(`${k}:\\s*(\\d+)px`).exec(t)![1])).toBeLessThanOrEqual(4);
  });

  it("nhãn, nút và hàng không có dạng viên thuốc", () => {
    const luat = css.flatMap(({ chu }) => [...chu.matchAll(/([^{}]+)\{([^{}]*border-radius:\s*var\(--r-pill\)[^{}]*)\}/g)].map((m) => m[1].trim()));
    expect(luat.length).toBeGreaterThan(0);
    // TD5 (Truong, 2026-12-29: "có thể bo tròn"): riêng thanh đầu trang được dạng viên; mọi chỗ khác giữ luật.
    for (const s of luat) for (const phan of s.split(",").map((x) => x.trim())) {
      if (!phan.startsWith(".site-header ") && phan !== ".site-header") expect(phan).not.toMatch(/chip|btn|tag|jump-nav|bell-link|demo-match|ll-ten/);
    }
  });

  it("danh sách là hàng kẻ mảnh, không phải chồng hộp", () => {
    const g = css.find((c) => c.ten.endsWith("globals.css"))!.chu;
    for (const s of ["notice-item", "list-row", "term-item", "club-row", "invite-card"]) {
      const m = new RegExp(`\\.${s} \\{([^}]*)\\}`).exec(g);
      expect(m, s).toBeTruthy();
      expect(m![1], s).not.toMatch(/border-radius|border:/);
    }
  });

  it("không có vạch màu dày ở một cạnh", () => {
    for (const { ten, chu } of css) expect(chu, ten).not.toMatch(/border-(inline-start|left): ([3-9]|\d\d)px/);
  });

  it("vàng chỉ dành cho bốc thăm và danh sách chờ", () => {
    const duoc = /components\/ui\/Badge\.tsx$|ket_qua\/DanhSachCho\.tsx$|ket-qua\/page\.tsx$/;
    expect(tsx.filter((f) => f.chu.includes("chip-draw") && !duoc.test(f.ten)).map((f) => f.ten)).toEqual([]);
    // màu vàng không gắn với loại câu lạc bộ: lớp chip-<loại> sinh từ dữ liệu không được có kiểu riêng
    for (const { ten, chu } of css) expect(chu, ten).not.toMatch(/\.chip-(selective|limited|free)\b/);
  });

  it("báo lỗi không trách người dùng", () => {
    for (const [k, v] of Object.entries(vi.hocKy.loi)) expect(v, k).not.toMatch(/bạn đã nhập sai|^(Yêu cầu|Email|Câu trả lời|Loại câu) không hợp lệ\.?$/i);
    for (const [k, v] of Object.entries(en.hocKy.loi)) expect(v, k).not.toMatch(/^Invalid \w+\.?$|you entered .*wrong/i);
  });

  it("chọn cookie xong thì không còn thanh nào", () => {
    const c = doc("src/components/BangDongYCookie.tsx");
    expect(c).not.toContain("cookie-ok");
    expect(c).toMatch(/if \(che === "an"\) return daLuu \? <p className="visually-hidden" role="status">/);
  });
});

describe("PX24: các trang QL3 đến QL6", () => {
  it("bảng phải điền hết thì không bị cắt ngang", () => {
    for (const p of ["src/components/diem_danh/DiemDanhClbView.tsx", "src/app/[locale]/s/[org]/ban-can-su/page.tsx"]) expect(doc(p), p).toContain("table-wrap bang-du");
    expect(doc("src/app/globals.css")).toMatch(/\.table-wrap\.bang-du \{ max-block-size: none; \}/);
  });

  it("biểu mẫu đề xuất dài nằm trong mục gấp, chỉ mở sẵn khi chưa có sự kiện", () => {
    expect(doc("src/components/cong_cu_clb/DsSuKien.tsx")).toContain("<details className=\"gy-mo\" open={d.su_kien.length === 0}>");
  });

  it("ô tròn và ô vuông dùng màu của hệ thống thiết kế", () => {
    expect(doc("src/app/globals.css")).toMatch(/input\[type="radio"\], input\[type="checkbox"\] \{ accent-color: var\(--text\); \}/);
  });
});
