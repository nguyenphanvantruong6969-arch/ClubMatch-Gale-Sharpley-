// PX7: dữ liệu và logic thuần của bảng lệnh Ctrl/⌘K (không đụng DOM để test gọi thẳng).
import { PATHNAMES } from "@/i18n/routes";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";

export type Muc = {
  id: string;
  nhan: string;
  nhom: "trang" | "hanhDong";
  /** Đường dẫn trong site (đã có tiền tố ngôn ngữ). */
  href?: string;
  hanhDong?: "doiGiaoDien";
};

/** Đường dẫn của từng vai trò (cổng quản trị `a`, giáo viên `t`): chỉ những trang không cần mã học kỳ. */
const TRANG: Record<"a" | "t", Array<[id: string, duong: string]>> = {
  a: [
    ["a_tongQuan", ""],
    ["a_thanhVien", "/thanh-vien"],
    ["a_nhatKy", "/nhat-ky"],
    ["a_thoaThuan", "/thoa-thuan-du-lieu"],
  ],
  t: [
    ["t_tongQuan", ""],
    ["t_danhSach", "/danh-sach"],
    ["t_lop", "/lop"],
    ["t_diemDanh", "/diem-danh"],
    ["t_thuThach", "/thu-thach"],
  ],
};

/** Mục của bảng lệnh cho một vai trò. `nhan` là bảng nhãn đã dịch (`px7.muc`). Org sai định dạng thì không có lối vào cổng. */
export function mucTheoVaiTro(vaiTro: "a" | "t", locale: string, org: string, nhan: Record<string, string>): Muc[] {
  const ra: Muc[] = [];
  if (SLUG.test(org)) {
    for (const [id, duong] of TRANG[vaiTro]) ra.push({ id, nhan: nhan[id] ?? id, nhom: "trang", href: hrefCong(locale, `/${vaiTro}/${org}${duong}`) });
  }
  const lang = locale === "en" ? "en" : "vi";
  ra.push({ id: "thongBao", nhan: nhan.thongBao ?? "thongBao", nhom: "trang", href: hrefCong(locale, PATHNAMES["/notifications"][lang]) });
  ra.push({ id: "dangXuat", nhan: nhan.dangXuat ?? "dangXuat", nhom: "trang", href: hrefCong(locale, PATHNAMES["/sign-out"][lang]) });
  ra.push({ id: "doiGiaoDien", nhan: nhan.doiGiaoDien ?? "doiGiaoDien", nhom: "hanhDong", hanhDong: "doiGiaoDien" });
  return ra;
}

/** Hạ chữ thường, bỏ dấu tiếng Việt (đ → d), gộp khoảng trắng. */
export function boDau(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Lọc theo mọi từ khoá (bỏ dấu, không phân biệt hoa thường). Khớp đầu chuỗi xếp trước; còn lại giữ thứ tự gốc. */
export function locMuc(muc: Muc[], truyVan: string): Muc[] {
  const q = boDau(truyVan);
  if (!q) return muc;
  const tu = q.split(" ");
  const diem = (m: Muc) => {
    const n = boDau(m.nhan);
    return tu.every((t) => n.includes(t)) ? (n.startsWith(tu[0]) ? 0 : 1) : -1;
  };
  return muc
    .map((m, i) => ({ m, i, d: diem(m) }))
    .filter((x) => x.d >= 0)
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .map((x) => x.m);
}

/** Vị trí đang chọn sau một phím (mũi tên quay vòng, Home / End). Danh sách rỗng giữ -1. */
export function diChuyen(hienTai: number, phim: string, n: number): number {
  if (n <= 0) return -1;
  if (phim === "ArrowDown") return (hienTai + 1) % n;
  if (phim === "ArrowUp") return (hienTai - 1 + n) % n;
  if (phim === "Home") return 0;
  if (phim === "End") return n - 1;
  return hienTai;
}
