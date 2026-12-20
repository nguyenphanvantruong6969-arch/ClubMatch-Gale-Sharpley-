import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { boDau, diChuyen, locMuc, mucTheoVaiTro, type Muc } from "../src/lib/bang_lenh/muc";
import vi from "../messages/vi.json";
import en from "../messages/en.json";

const nhan = vi.px7.muc as Record<string, string>;
const ids = (m: Muc[]) => m.map((x) => x.id);

describe("PX7 mục theo vai trò", () => {
  it("quản trị chỉ thấy lối vào quản trị, giáo viên chỉ thấy lối vào giáo viên", () => {
    const a = mucTheoVaiTro("a", "vi", "truong-a", nhan);
    const t = mucTheoVaiTro("t", "vi", "truong-a", nhan);
    expect(a.some((m) => m.href === "/a/truong-a/thanh-vien")).toBe(true);
    expect(a.some((m) => m.href?.startsWith("/t/"))).toBe(false);
    expect(t.some((m) => m.href === "/t/truong-a/lop")).toBe(true);
    expect(t.some((m) => m.href?.startsWith("/a/"))).toBe(false);
  });
  it("tiếng Anh có tiền tố /en; org sai định dạng thì không có lối vào cổng", () => {
    expect(mucTheoVaiTro("a", "en", "truong-a", nhan).some((m) => m.href === "/en/a/truong-a/thanh-vien")).toBe(true);
    const sai = mucTheoVaiTro("a", "vi", "../x", nhan);
    expect(sai.some((m) => m.href?.includes("/a/"))).toBe(false);
  });
  it("mọi mục có nhãn, id không trùng, href chỉ là đường dẫn trong site", () => {
    for (const vr of ["a", "t"] as const) {
      const m = mucTheoVaiTro(vr, "vi", "truong-a", nhan);
      expect(new Set(ids(m)).size).toBe(m.length);
      for (const x of m) {
        expect(x.nhan, x.id).toBeTruthy();
        if (x.href) expect(x.href).toMatch(/^\/(?![/\\])/);
      }
      expect(m.some((x) => x.hanhDong === "doiGiaoDien")).toBe(true);
    }
  });
  it("nhãn đủ ở cả hai ngôn ngữ", () => {
    expect(Object.keys(en.px7.muc).sort()).toEqual(Object.keys(vi.px7.muc).sort());
  });
});

describe("PX7 đường dẫn có thật", () => {
  const goc = fileURLToPath(new URL("../src/app/[locale]", import.meta.url));
  it("mọi trang của a và t trỏ tới thư mục thật, Thông báo và Đăng xuất dùng đường dẫn đã dịch", () => {
    for (const vr of ["a", "t"] as const) {
      for (const m of mucTheoVaiTro(vr, "vi", "truong-a", nhan).filter((x) => x.href?.startsWith(`/${vr}/`))) {
        const phan = m.href!.split("/").slice(3); // ["", vr, org, ...]
        expect(existsSync(`${goc}/${vr}/[org]${phan.length ? "/" + phan.join("/") : ""}/page.tsx`), m.href).toBe(true);
      }
    }
    const a = mucTheoVaiTro("a", "vi", "truong-a", nhan);
    expect(a.find((m) => m.id === "thongBao")?.href).toBe("/thong-bao");
    expect(a.find((m) => m.id === "dangXuat")?.href).toBe("/dang-xuat");
    expect(mucTheoVaiTro("a", "en", "truong-a", nhan).find((m) => m.id === "thongBao")?.href).toBe("/en/notifications");
  });
});

describe("PX7 lọc", () => {
  const m = mucTheoVaiTro("a", "vi", "truong-a", nhan);
  it("bỏ dấu và hoa thường", () => {
    expect(boDau("Thành Viên Đăng")).toBe("thanh vien dang");
    expect(locMuc(m, "thanh vien").some((x) => x.href?.endsWith("/thanh-vien"))).toBe(true);
    expect(locMuc(m, "THÀNH VIÊN").some((x) => x.href?.endsWith("/thanh-vien"))).toBe(true);
  });
  it("trống thì trả tất cả; không khớp thì rỗng; mọi từ phải khớp", () => {
    expect(locMuc(m, "  ")).toEqual(m);
    expect(locMuc(m, "zzzzqq")).toEqual([]);
    expect(locMuc(m, "thanh zzzz")).toEqual([]);
  });
  it("khớp đầu chuỗi xếp trước khớp giữa chuỗi", () => {
    const r = locMuc([{ id: "1", nhan: "Xem lại nhật ký", nhom: "trang" }, { id: "2", nhan: "Nhật ký", nhom: "trang" }], "nhat");
    expect(ids(r)).toEqual(["2", "1"]);
  });
});

describe("PX7 phím mũi tên", () => {
  it("lên / xuống quay vòng, Home / End nhảy, danh sách rỗng giữ -1", () => {
    expect(diChuyen(0, "ArrowDown", 3)).toBe(1);
    expect(diChuyen(2, "ArrowDown", 3)).toBe(0);
    expect(diChuyen(0, "ArrowUp", 3)).toBe(2);
    expect(diChuyen(1, "Home", 3)).toBe(0);
    expect(diChuyen(1, "End", 3)).toBe(2);
    expect(diChuyen(0, "ArrowDown", 0)).toBe(-1);
  });
});

describe("PX7 gắn vào cổng", () => {
  const doc = (r: string) => readFileSync(fileURLToPath(new URL(r, import.meta.url)), "utf8");
  it("chỉ layout a và t dùng bảng lệnh, không dùng layout s (học sinh) hay layout gốc", () => {
    expect(doc("../src/app/[locale]/a/[org]/layout.tsx")).toContain("BangLenhCong");
    expect(doc("../src/app/[locale]/t/[org]/layout.tsx")).toContain("BangLenhCong");
    expect(doc("../src/app/[locale]/s/[org]/layout.tsx")).not.toContain("BangLenh");
    expect(doc("../src/app/[locale]/layout.tsx")).not.toContain("BangLenh");
  });
  it("tải trễ phần nặng và dùng <dialog> gốc, không thêm gói", () => {
    expect(doc("../src/components/bang_lenh/BangLenhGoi.tsx")).toMatch(/lazy\(\s*\(\)\s*=>\s*import\(/);
    expect(doc("../src/components/bang_lenh/BangLenh.tsx")).toContain("<dialog");
    expect(JSON.parse(doc("../package.json")).dependencies).not.toHaveProperty("cmdk");
  });
});
