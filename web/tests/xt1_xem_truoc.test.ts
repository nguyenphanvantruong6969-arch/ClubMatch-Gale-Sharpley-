import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { chiTietClb } from "@/lib/dang_ky/chi_tiet";
import type { ClbDangKy } from "@/lib/hoc_ky/phieu_dang_ky";
import { docFlash } from "@/lib/portal/dieu_huong";
import type { Rest } from "@/lib/db/rest";
import { docGioiThieu, docXemTruoc, dongSoCho, gopXemTruoc, nhomTheoBuoi, soChuaGioiThieu, type ClbXemTruoc, type XemTruoc } from "@/lib/xem_truoc/du_lieu";

const clb = (id: string, day_id: string, o: Partial<ClbXemTruoc> = {}): ClbXemTruoc => ({
  id, day_id, name: id, type: "LIMITED", description: "", capacity: 5, room_capacity: null,
  buoi_thuong_lam: "", can_chuan_bi: "", nguoi_phu_trach: "", quan_tam: false, ...o,
});
const XT: XemTruoc = {
  term: { id: "t", name: "HK", phase: "PRECHECK" }, bat: true,
  buoi: [{ id: "d1", label: "T2", weekday: 1 }, { id: "d2", label: "T3", weekday: 2 }],
  clb: [clb("a", "d1"), clb("b", "d1", { quan_tam: true, can_chuan_bi: " Mang vở " }), clb("c", "d2")],
};
const goc: ClbDangKy[] = [
  { id: "b", day_id: "d1", name: "b", description: "", type: "LIMITED" },
  { id: "z", day_id: "d1", name: "z", description: "", type: "FREE" },
  { id: "a", day_id: "d1", name: "a", description: "", type: "LIMITED" },
];

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

describe("XT1 xem trước câu lạc bộ", () => {
  it("nhóm theo buổi; lọc đã đánh dấu bỏ buổi trống", () => {
    expect(nhomTheoBuoi(XT, null).map((b) => [b.id, b.clb.map((c) => c.id)])).toEqual([["d1", ["a", "b"]], ["d2", ["c"]]]);
    expect(nhomTheoBuoi(XT, new Set(["b"])).map((b) => [b.id, b.clb.map((c) => c.id)])).toEqual([["d1", ["b"]]]);
    expect(nhomTheoBuoi(XT, new Set())).toEqual([]);
  });

  it("gộp vào phiếu không đổi thứ tự, không đổi danh sách", () => {
    const ra = gopXemTruoc(goc, XT);
    expect(ra.map((c) => c.id)).toEqual(["b", "z", "a"]);
    expect(ra[0].quanTam).toBe(true);
    expect(ra[1]).toEqual(goc[1]);
    expect(ra[2].quanTam).toBe(false);
    expect(gopXemTruoc(goc, null)).toBe(goc);
  });

  it("thẻ chi tiết chỉ hiện dòng có chữ", () => {
    const [b, z] = gopXemTruoc(goc, XT);
    expect(chiTietClb(b).gioiThieu).toEqual([{ khoa: "can_chuan_bi", chu: "Mang vở" }]);
    expect(chiTietClb(z).gioiThieu).toBeUndefined();
  });

  it("chưa chạy migration hoặc bị từ chối thì coi như không có", async () => {
    const rest = { rpc: async () => ({ ok: false, data: null, errors: [{ code: "loi_chung", params: {} }] }) } as unknown as Rest;
    expect(await docXemTruoc(rest, "x")).toBeNull();
  });

  it("form giới thiệu: cắt trắng, từ chối khi quá dài, \\r\\n tính một ký tự", () => {
    expect(docGioiThieu(form({ mo_ta: " a ", can_chuan_bi: "b" }))).toEqual({ mo_ta: "a", buoi_thuong_lam: "", can_chuan_bi: "b", nguoi_phu_trach: "" });
    expect(docGioiThieu(form({ nguoi_phu_trach: "x".repeat(101) }))).toBeNull();
    expect(docGioiThieu(form({ can_chuan_bi: "a\r\n".repeat(150) }))).not.toBeNull();
  });

  it("đếm CLB chưa có chữ nào", () => {
    const g = (club_id: string, c = "") => ({ club_id, buoi_thuong_lam: "", can_chuan_bi: c, nguoi_phu_trach: "" });
    expect(soChuaGioiThieu([{ id: "a" }, { id: "b", description: "có" }, { id: "c", description: " " }, { id: "d" }], [g("a", "x"), g("c")])).toBe(2);
  });

  it("vi và en cùng khoá; lời sau khi lưu có đủ", () => {
    expect(Object.keys(vi.xemTruoc).sort()).toEqual(Object.keys(en.xemTruoc).sort());
    expect(Object.keys(vi.hocKy.giaoVien.gioiThieu).sort()).toEqual(Object.keys(en.hocKy.giaoVien.gioiThieu).sort());
    for (const ok of ["daLuuGioiThieu", "daBatXemTruoc", "daTatXemTruoc"] as const) {
      expect(docFlash({ ok })).toEqual({ ok, params: {} });
      expect(vi.hocKy.chiTiet[ok] && en.hocKy.chiTiet[ok]).toBeTruthy();
    }
    expect(vi.hocKy.loi.hoc_ky_da_luu_tru && en.hocKy.loi.hoc_ky_da_luu_tru).toBeTruthy();
  });

  it("lời tiếng Việt không xưng «em», không dùng dấu chấm giữa", () => {
    const moi = JSON.stringify([vi.xemTruoc, vi.hocKy.giaoVien.gioiThieu, vi.dangKy.chiTiet, vi.dangKy.chon.daDanhDau]);
    expect(moi).not.toMatch(/(^|[\s"])em([\s".,]|$)/i);
    expect(moi).not.toContain("\u00b7");
  });

  it("số chỗ: chỉ tiêu trước, rồi sức chứa phòng, trống thì ẩn", () => {
    expect(dongSoCho({ capacity: 20, room_capacity: null })).toEqual({ khoa: "soChoNhan", n: 20 });
    expect(dongSoCho({ capacity: null, room_capacity: 30 })).toEqual({ khoa: "sucChua", n: 30 });
    expect(dongSoCho({ capacity: null, room_capacity: null })).toBeNull();
  });

  const doc = (p: string) => readFileSync(join(__dirname, "..", "src", p), "utf8");

  it("nút đánh dấu không bị disabled khi đang lưu (giữ tiêu điểm bàn phím)", () => {
    const s = doc("components/xem_truoc/DsXemTruoc.tsx");
    expect(s).toContain("aria-disabled={dang.has(c.id)}");
    expect(s).not.toMatch(/\sdisabled=/);
  });

  it("tệp mới của XT1 không có dấu chấm giữa", () => {
    for (const p of ["app/[locale]/s/[org]/cau-lac-bo/page.tsx", "components/xem_truoc/DsXemTruoc.tsx", "components/xem_truoc/GioiThieuForm.tsx", "lib/xem_truoc/du_lieu.ts"]) {
      expect(doc(p), p).not.toContain("\u00b7");
    }
  });
});
