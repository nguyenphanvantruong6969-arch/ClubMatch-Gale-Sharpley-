import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { crc32 as crcNode } from "node:zlib";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { tenTep, theoClb, theoLop, trangXlsx, type DanhSachXep } from "@/lib/phan_bo/danh_sach";
import { LOAI_BIET } from "@/lib/thong_bao/du_lieu";
import { crc32, taoXlsx, tenTrang, zip } from "@/lib/xuat/xlsx";

const D: DanhSachXep = {
  term: { id: "t", name: "Học kỳ 1 – 2026", phase: "PUBLISHED" },
  pham_vi: "admin", clb_phu_trach: null, lop_duoc_gan: null,
  buoi: [{ id: "d1", label: "Thứ 3" }, { id: "d2", label: "Thứ 5" }],
  clb: [{ id: "c2", name: "Robot", day_id: "d1" }, { id: "c1", name: "Cờ vua", day_id: "d1" }, { id: "c3", name: "Bóng rổ", day_id: "d2" }],
  hoc_sinh: [
    { k: 1, day_id: "d1", club_id: "c1", ten: "Lan", ma: "HS2", lop: "10A2" },
    { k: 1, day_id: "d2", club_id: "c3", ten: "Lan", ma: "HS2", lop: "10A2" },
    { k: 2, day_id: "d1", club_id: "c1", ten: "An", ma: "HS1", lop: "10A10" },
    { k: 2, day_id: "d2", club_id: null, ten: "An", ma: "HS1", lop: "10A10" },
    { k: 3, day_id: "d1", club_id: "c1", ten: "=HYPERLINK(\"x\")", ma: "HS3", lop: "10A2" },
  ],
};
const N = { stt: "STT", ten: "Tên", ma: "Mã", lop: "Lớp", buoi: "Buổi", clb: "CLB", chuaCo: "Chưa có chỗ", khongTen: "?", khongLop: "Chưa xếp lớp" };

/** Đọc các mục của ZIP lưu thẳng (đủ để kiểm tệp tự tạo). */
function docZip(b: Uint8Array): Map<string, string> {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const ra = new Map<string, string>();
  let o = 0;
  while (v.getUint32(o, true) === 0x04034b50) {
    const n = v.getUint32(o + 18, true);
    const lt = v.getUint16(o + 26, true);
    const ten = new TextDecoder().decode(b.subarray(o + 30, o + 30 + lt));
    const d = b.subarray(o + 30 + lt, o + 30 + lt + n);
    expect(v.getUint32(o + 14, true)).toBe(crcNode(d));
    ra.set(ten, new TextDecoder().decode(d));
    o += 30 + lt + n;
  }
  expect(v.getUint32(b.length - 22, true)).toBe(0x06054b50);
  return ra;
}

describe("C5 nhóm danh sách", () => {
  it("theo CLB: thứ tự buổi rồi tên; học sinh theo lớp rồi tên; CLB rỗng vẫn có", () => {
    const g = theoClb(D);
    expect(g.map((c) => c.name)).toEqual(["Cờ vua", "Robot", "Bóng rổ"]);
    expect(g[0].hocSinh.map((h) => h.ma)).toEqual(["HS3", "HS2", "HS1"]);
    expect(g[1].hocSinh).toEqual([]);
  });
  it("theo lớp: mỗi em một dòng, CLB từng buổi, chưa có chỗ là null; lớp sắp theo số", () => {
    const l = theoLop(D);
    expect(l.map((x) => x.lop)).toEqual(["10A2", "10A10"]);
    expect(l[1].dong).toEqual([{ ten: "An", ma: "HS1", clb: ["Cờ vua", null] }]);
    expect(l[0].dong[1]).toEqual({ ten: "Lan", ma: "HS2", clb: ["Cờ vua", "Bóng rổ"] });
  });
  it("giáo viên chỉ có phạm vi của mình", () => {
    const gv = { ...D, pham_vi: "giao_vien" as const, clb_phu_trach: ["c3"], lop_duoc_gan: ["10A10"] };
    expect(theoClb(gv).map((c) => c.id)).toEqual(["c3"]);
    expect(theoLop(gv).map((x) => x.lop)).toEqual(["10A10"]);
  });
});

describe("C5 Excel", () => {
  it("CRC32 khớp zlib", () => {
    for (const s of ["", "a", "Học kỳ – Cờ vua"]) {
      const b = new TextEncoder().encode(s);
      expect(crc32(b)).toBe(crcNode(b));
    }
  });
  it("tên trang hợp lệ và không trùng", () => {
    expect(tenTrang(["Cờ vua", "Cờ vua", "a/b:c*d?[e]", "", "x".repeat(40), "x".repeat(40)]))
      .toEqual(["Cờ vua", "Cờ vua (2)", "a b c d  e", "Trang 4", "x".repeat(31), `${"x".repeat(27)} (2)`]);
  });
  it("tệp có đủ phần, chuỗi không thành công thức, ký tự đặc biệt được thoát", () => {
    const f = docZip(taoXlsx(trangXlsx(D, "clb", N)));
    for (const k of ["[Content_Types].xml", "_rels/.rels", "xl/workbook.xml", "xl/_rels/workbook.xml.rels", "xl/styles.xml",
      "xl/worksheets/sheet1.xml", "xl/worksheets/sheet3.xml"]) expect(f.has(k)).toBe(true);
    const s1 = f.get("xl/worksheets/sheet1.xml") ?? "";
    expect(s1).toContain('t="inlineStr"');
    expect(s1).toContain("=HYPERLINK(&quot;x&quot;)");
    expect(s1).not.toContain("<f>");
    expect(f.get("xl/workbook.xml")).toContain('name="Cờ vua"');
  });
  it("Excel theo lớp có cột từng buổi", () => {
    const t = trangXlsx(D, "lop", N);
    expect(t.map((x) => x.ten)).toEqual(["10A2", "10A10"]);
    expect(t[1].dong).toEqual([["STT", "Tên", "Mã", "CLB: Thứ 3", "CLB: Thứ 5"], [1, "An", "HS1", "Cờ vua", "Chưa có chỗ"]]);
  });
  it("cùng dữ liệu ra cùng tệp", () => {
    expect(Buffer.from(taoXlsx(trangXlsx(D, "lop", N))).equals(Buffer.from(taoXlsx(trangXlsx(D, "lop", N))))).toBe(true);
  });
  it("ZIP mở được bằng công cụ chuẩn khi có (unzip -t)", () => {
    const thu = mkdtempSync(join(tmpdir(), "c5-"));
    const p = join(thu, "a.zip");
    writeFileSync(p, zip([{ ten: "a.txt", noiDung: "xin chào" }]));
    try {
      expect(execFileSync("unzip", ["-t", p]).toString()).toContain("No errors");
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    }
  });
  it("tên tệp ASCII", () => {
    expect(tenTep("Học kỳ 1 – 2026", "clb")).toBe("danh_sach_clb_Hoc_ky_1_2026.xlsx");
    expect(tenTep("Đợt 2", "lop")).toBe("danh_sach_lop_Dot_2.xlsx");
    expect(tenTep("—", "lop")).toBe("danh_sach_lop_hoc_ky.xlsx");
  });
});

describe("C5 chữ", () => {
  it("có thông báo danh sách sẵn sàng và nhãn cột ở hai ngôn ngữ", () => {
    expect(LOAI_BIET).toContain("danh_sach_san_sang");
    for (const m of [vi, en]) {
      expect(m.thongBao.loai.danh_sach_san_sang).toContain("{hocKy}");
      for (const k of ["stt", "ten", "ma", "lop", "buoi", "clb", "kyTen"] as const) expect(m.danhSach.cot[k]).toBeTruthy();
      expect(m.hocKy.loi.chua_cong_bo && m.hocKy.loi.chua_chon_lan_xep).toBeTruthy();
    }
  });
});
