import type { Kq, Rest } from "@/lib/db/rest";
import type { O, Trang } from "@/lib/xuat/xlsx";
import { boDau } from "@/lib/bang_lenh/muc";

/** C5: dữ liệu của `danh_sach_xep(term)` (lần xếp đã chọn, theo phạm vi người gọi) và cách dựng danh sách CLB / lớp. */
export type HsXep = { k: number; day_id: string; club_id: string | null; ten: string; ma: string; lop: string };
export type DanhSachXep = {
  term: { id: string; name: string; phase: string };
  pham_vi: "admin" | "giao_vien";
  clb_phu_trach: string[] | null;
  lop_duoc_gan: string[] | null;
  buoi: { id: string; label: string }[];
  clb: { id: string; name: string; day_id: string }[];
  hoc_sinh: HsXep[];
};
export const KIEU_DANH_SACH = ["clb", "lop"] as const;
export type KieuDanhSach = (typeof KIEU_DANH_SACH)[number];

export function docDanhSach(rest: Rest, termId: string): Promise<Kq<DanhSachXep>> {
  return rest.rpc<DanhSachXep>("danh_sach_xep", { p_term: termId });
}

const so = new Intl.Collator("vi", { numeric: true, sensitivity: "base" });
const theoTen = (a: HsXep, b: HsXep) => so.compare(a.lop, b.lop) || so.compare(a.ten, b.ten) || so.compare(a.ma, b.ma);

export type NhomClb = { id: string; name: string; buoi: string; hocSinh: HsXep[] };

/** Mỗi CLB một nhóm (theo thứ tự buổi rồi tên). Giáo viên CLB chỉ có CLB mình phụ trách; CLB rỗng vẫn có (để biết là rỗng). */
export function theoClb(d: DanhSachXep): NhomClb[] {
  const thuTuBuoi = new Map(d.buoi.map((b, i) => [b.id, i]));
  const tenBuoi = new Map(d.buoi.map((b) => [b.id, b.label]));
  const phuTrach = d.clb_phu_trach ? new Set(d.clb_phu_trach) : null;
  return d.clb
    .filter((c) => !phuTrach || phuTrach.has(c.id))
    .sort((a, b) => (thuTuBuoi.get(a.day_id) ?? 99) - (thuTuBuoi.get(b.day_id) ?? 99) || so.compare(a.name, b.name))
    .map((c) => ({ id: c.id, name: c.name, buoi: tenBuoi.get(c.day_id) ?? "", hocSinh: d.hoc_sinh.filter((h) => h.club_id === c.id).sort(theoTen) }));
}

export type DongLop = { ten: string; ma: string; clb: (string | null)[] };
export type NhomLop = { lop: string; dong: DongLop[] };

/** Mỗi lớp một nhóm; mỗi em một dòng với CLB của từng buổi (null = chưa có chỗ). Chỉ lớp được gán với chủ nhiệm. */
export function theoLop(d: DanhSachXep): NhomLop[] {
  const tenClb = new Map(d.clb.map((c) => [c.id, c.name]));
  const gan = d.lop_duoc_gan ? new Set(d.lop_duoc_gan) : null;
  const em = new Map<number, HsXep[]>();
  for (const h of d.hoc_sinh) {
    if (gan && !gan.has(h.lop)) continue;
    em.set(h.k, [...(em.get(h.k) ?? []), h]);
  }
  const lop = new Map<string, DongLop[]>();
  for (const ds of em.values()) {
    const h = ds[0];
    const dong = { ten: h.ten, ma: h.ma, clb: d.buoi.map((b) => { const x = ds.find((y) => y.day_id === b.id); return x?.club_id ? tenClb.get(x.club_id) ?? null : null; }) };
    lop.set(h.lop, [...(lop.get(h.lop) ?? []), dong]);
  }
  return [...lop.entries()]
    .sort(([a], [b]) => so.compare(a, b))
    .map(([l, dong]) => ({ lop: l, dong: dong.sort((a, b) => so.compare(a.ten, b.ten) || so.compare(a.ma, b.ma)) }));
}

/** PX25: ô tìm (tên, mã hoặc lớp; không cần gõ dấu) và ô lọc lớp. `lop: null` là mọi lớp, chuỗi rỗng là học sinh chưa xếp lớp. */
export type LocDanhSach = { tim: string; lop: string | null };
/** Giá trị trên URL cho "chưa xếp lớp" (`lop=` rỗng là mọi lớp). */
export const LOP_TRONG = "__chua_xep";

export function docLoc(sp: Record<string, string | string[] | undefined>): LocDanhSach {
  const tim = typeof sp.tim === "string" ? sp.tim.trim().slice(0, 80) : "";
  const lop = typeof sp.lop === "string" && sp.lop !== "" ? sp.lop.slice(0, 80) : null;
  return { tim, lop: lop === LOP_TRONG ? "" : lop };
}

export const dangLoc = (l: LocDanhSach) => l.tim !== "" || l.lop !== null;

/** Tham số URL của bộ lọc (chỉ những ô đang dùng). */
export function thamSoLoc(l: LocDanhSach): Record<string, string> {
  return { ...(l.tim ? { tim: l.tim } : {}), ...(l.lop === null ? {} : { lop: l.lop || LOP_TRONG }) };
}

/** Giữ học sinh khớp MỌI từ trong ô tìm và đúng lớp. Không đổi phạm vi người xem: chỉ bớt dòng của dữ liệu đã đọc. */
export function locDanhSach(d: DanhSachXep, l: LocDanhSach): DanhSachXep {
  if (!dangLoc(l)) return d;
  const tu = boDau(l.tim).split(" ").filter(Boolean);
  return {
    ...d,
    hoc_sinh: d.hoc_sinh.filter((h) => {
      if (l.lop !== null && h.lop !== l.lop) return false;
      const chu = boDau(`${h.ten} ${h.ma} ${h.lop}`);
      return tu.every((x) => chu.includes(x));
    }),
  };
}

/** Các lớp có trong danh sách, sắp theo số (10A2 trước 10A10); lớp trống đứng cuối. */
export function cacLop(d: DanhSachXep): string[] {
  return [...new Set(d.hoc_sinh.map((h) => h.lop))].sort((a, b) => Number(a === "") - Number(b === "") || so.compare(a, b));
}

/** Số học sinh khác nhau đang hiện ở một kiểu danh sách (một em có nhiều buổi chỉ đếm một lần). */
export function demHocSinh(d: DanhSachXep, kieu: KieuDanhSach): number {
  if (kieu === "clb") return new Set(theoClb(d).flatMap((c) => c.hocSinh.map((h) => h.k))).size;
  return theoLop(d).reduce((n, l) => n + l.dong.length, 0);
}

export type NhanCot = { stt: string; ten: string; ma: string; lop: string; buoi: string; clb: string; chuaCo: string; khongTen: string; khongLop: string };

/** Trang Excel: mỗi CLB (hoặc mỗi lớp) một trang, dòng đầu là tiêu đề cột. */
export function trangXlsx(d: DanhSachXep, kieu: KieuDanhSach, n: NhanCot): Trang[] {
  if (kieu === "clb") {
    return theoClb(d).map((c) => ({
      ten: c.name,
      doRong: [6, 32, 14, 10, 16],
      dong: [[n.stt, n.ten, n.ma, n.lop, n.buoi] as O[]].concat(c.hocSinh.map((h, i) => [i + 1, h.ten || n.khongTen, h.ma, h.lop, c.buoi])),
    }));
  }
  return theoLop(d).map((l) => ({
    ten: l.lop || n.khongLop,
    doRong: [6, 32, 14, ...d.buoi.map(() => 24)],
    dong: [[n.stt, n.ten, n.ma, ...d.buoi.map((b) => `${n.clb}: ${b.label}`)] as O[]]
      .concat(l.dong.map((x, i) => [i + 1, x.ten || n.khongTen, x.ma, ...x.clb.map((c) => c ?? n.chuaCo)])),
  }));
}

/** Tên tệp an toàn (ASCII) cho Content-Disposition. */
export function tenTep(hocKy: string, kieu: KieuDanhSach): string {
  const goc = hocKy.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60) || "hoc_ky";
  return `${kieu === "clb" ? "danh_sach_clb" : "danh_sach_lop"}_${goc}.xlsx`;
}
