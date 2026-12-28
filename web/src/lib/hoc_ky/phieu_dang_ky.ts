/**
 * Phiếu đăng ký của học sinh (W3-L4): các hàm THUẦN cho màn hình đăng ký. Không gọi mạng; tải/lưu nằm ở `dang_ky/du_lieu.ts`.
 * Huy chương và mặc định lấy từ `huy_chuong.ts` (ngoại lệ bất biến 2: mặc định suy từ hạng CHỈ ở lớp đăng ký này,
 * và mọi cách đặt đều với tới được bằng `datHuyChuongVaoO`).
 */
import { doiThuTu, hoanDoi, macDinh, type Loai, type Medal, type TrangThaiNgay } from "./huy_chuong";
import type { Loi } from "../db/rest";

export const TOI_DA_NGUYEN_VONG = 10;
/** Chu kỳ cập nhật bộ đếm chỗ (giây): KHÔNG nhỏ hơn 15 (KIEN_TRUC §1.6; không dùng Realtime cho học sinh). */
export const CHU_KY_DEM_CHO_GIAY = 30;
export const THU_TU_HUY_CHUONG: Medal[] = ["GOLD", "SILVER", "BRONZE"];

export interface ClbDangKy {
  id: string; day_id: string; name: string; description: string; type: Loai;
  /** F3/A3 (thẻ CLB, chỉ để hiển thị): sức chứa phòng; không có thì null/không đặt. */
  room_capacity?: number | null;
  /** F3/A3: khung giờ thử thách của CLB Tuyển chọn, nếu RLS cho học sinh thấy (chỉ sau khi em đã liệt kê CLB). */
  thuThach?: { opens_at: string; closes_at: string } | null;
  /** XT1 (chỉ để hiển thị): ba dòng giới thiệu của CLB. */
  gioiThieu?: { buoi_thuong_lam: string; can_chuan_bi: string; nguoi_phu_trach: string };
  /** XT1: học sinh tự đánh dấu quan tâm. Không đổi nguyện vọng, huy chương hay thứ tự. */
  quanTam?: boolean;
  /** BT1 (chỉ để hiển thị): mã chủ đề, quyết định hình bên cạnh tên. */
  chuDe?: string | null;
}
export interface NgayDangKy { id: string; label: string }
/** dayId → trạng thái của ngày đó. */
export type Phieu = Record<string, TrangThaiNgay>;

export const phieuRong = (ngay: NgayDangKy[]): Phieu => Object.fromEntries(ngay.map((d) => [d.id, macDinh([], () => "LIMITED")]));

/** Đổi chỗ một dòng lên/xuống (`huong` -1 = Lên, +1 = Xuống). Ra khỏi biên: giữ nguyên. */
export function dichChuyen(ds: string[], viTri: number, huong: -1 | 1): string[] {
  const den = viTri + huong;
  if (viTri < 0 || viTri >= ds.length || den < 0 || den >= ds.length) return ds;
  const ra = [...ds];
  [ra[viTri], ra[den]] = [ra[den], ra[viTri]];
  return ra;
}

/** Kéo-thả: đưa dòng `tu` tới vị trí `den` (các dòng khác dịch chỗ). */
export function dua(ds: string[], tu: number, den: number): string[] {
  if (tu < 0 || tu >= ds.length) return ds;
  const d = Math.max(0, Math.min(ds.length - 1, den));
  if (d === tu) return ds;
  const ra = [...ds];
  const [x] = ra.splice(tu, 1);
  ra.splice(d, 0, x);
  return ra;
}

/** Khung của một dòng trong danh sách, đo lúc bắt đầu kéo: mép trên so với danh sách, và chiều cao. */
export interface KhungDong { tren: number; cao: number }

/**
 * Kéo-thả: dòng `tu` đang lệch `dy` so với chỗ ban đầu thì sẽ nằm ở vị trí nào.
 * Đổi chỗ khi mép của dòng đang kéo qua giữa dòng bên cạnh. Bấm giữ mà chưa kéo (`dy` = 0) thì không đổi gì.
 */
export function viTriKeo(khung: KhungDong[], tu: number, dy: number): number {
  const minh = khung[tu];
  if (!minh) return tu;
  const giua = (k: KhungDong) => k.tren + k.cao / 2;
  let den = tu;
  while (dy > 0 && den < khung.length - 1 && minh.tren + minh.cao + dy > giua(khung[den + 1])) den++;
  while (dy < 0 && den > 0 && minh.tren + dy < giua(khung[den - 1])) den--;
  return den;
}

/** Dòng `i` phải nhường chỗ bao nhiêu khi dòng `tu` đang được kéo tới vị trí `den`. */
export function nhuongCho(khung: KhungDong[], tu: number, den: number, i: number): number {
  if (i === tu) return 0;
  // Chỗ mà dòng đang kéo chiếm: chiều cao của nó cộng khoảng hở giữa hai dòng.
  const ho = khung.length > 1 ? khung[1].tren - khung[0].tren - khung[0].cao : 0;
  if (i > tu && i <= den) return -(khung[tu].cao + ho);
  if (i < tu && i >= den) return khung[tu].cao + ho;
  return 0;
}

/** Thêm CLB vào cuối danh sách (đã có hoặc đã đủ 10: không đổi). */
export function themVaoDanhSach(t: TrangThaiNgay, id: string, loaiCua: (id: string) => Loai): TrangThaiNgay {
  if (t.thuTu.includes(id) || t.thuTu.length >= TOI_DA_NGUYEN_VONG) return t;
  return capNhatThuTu(t, [...t.thuTu, id], loaiCua);
}

export function boKhoiDanhSach(t: TrangThaiNgay, id: string, loaiCua: (id: string) => Loai): TrangThaiNgay {
  return capNhatThuTu(t, t.thuTu.filter((x) => x !== id), loaiCua);
}

/** Đổi thứ tự bằng đúng `doiThuTu` của huy_chuong (còn mặc định thì suy lại, đã chỉnh tay thì giữ). */
export function capNhatThuTu(t: TrangThaiNgay, thuTuMoi: string[], loaiCua: (id: string) => Loai): TrangThaiNgay {
  return doiThuTu(t, thuTuMoi, loaiCua).trangThai;
}

/** CLB đang giữ huy chương `m` (nếu có). */
export const giuHuyChuong = (t: TrangThaiNgay, m: Medal): string | undefined => Object.keys(t.huyChuong).find((id) => t.huyChuong[id] === m);

/**
 * Điều khiển đổi huy chương theo ô: "ô Vàng nay thuộc CLB `chon`". CLB `chon` đang giữ huy chương khác → hai bên đổi chỗ;
 * chưa có huy chương → huy chương chuyển sang. Với 3 CLB không Tự do, dãy thao tác này tới được cả 6 cách đặt.
 */
export function datHuyChuongVaoO(t: TrangThaiNgay, o: Medal, chon: string, loaiCua: (id: string) => Loai): TrangThaiNgay {
  const giu = giuHuyChuong(t, o);
  if (giu === chon || !t.thuTu.includes(chon) || loaiCua(chon) === "FREE") return t;
  if (giu) return hoanDoi(t, giu, chon, loaiCua).trangThai;
  // Ô đang trống (huy chương đã chỉnh tay, CLB giữ ô bị bỏ khỏi danh sách): CLB `chon` nhận ô, huy chương cũ của nó (nếu có) bỏ trống.
  const hc = { ...t.huyChuong, [chon]: o };
  return { ...t, huyChuong: hc, laMacDinh: false };
}

/** CLB có thể nhận huy chương trong danh sách (không phải Tự do). */
export const clbNhanHuyChuong = (t: TrangThaiNgay, loaiCua: (id: string) => Loai): string[] => t.thuTu.filter((id) => loaiCua(id) !== "FREE");

/** Kiểm trước khi NỘP: mỗi buổi cần ít nhất một nguyện vọng. Lỗi là `{code, params}` với `ngay` = nhãn buổi. */
export function kiemTraNop(p: Phieu, ngay: NgayDangKy[]): Loi[] {
  const thieu = ngay.filter((d) => (p[d.id]?.thuTu.length ?? 0) === 0).map((d) => d.label);
  return thieu.length ? [{ code: "ngay_chua_chon", params: { ngay: thieu.join(", ") } }] : [];
}

/** Dạng gửi cho hàm SQL `luu_dang_ky`. */
export function thanhPayload(p: Phieu, ngay: NgayDangKy[]) {
  return ngay.map((d) => {
    const t = p[d.id] ?? macDinh([], () => "LIMITED");
    return { day_id: d.id, clubs: t.thuTu, medals: t.huyChuong, is_default: t.laMacDinh };
  });
}

/** BT9: dấu của một phiếu, để biết máy chủ đã nhận đúng thứ đang hiện chưa. Không tính thứ tự ghi các huy chương. */
export const khoaPhieu = (p: Phieu, ngay: NgayDangKy[]) =>
  JSON.stringify(thanhPayload(p, ngay).map((d) => ({ ...d, medals: Object.entries(d.medals).sort(([a], [b]) => a.localeCompare(b)) })));

export interface DongNguyenVong { day_id: string; club_id: string; rank: number }
export interface DongHuyChuong { day_id: string; club_id: string; medal: Medal; is_default: boolean }

/** Dựng lại phiếu từ các dòng đã lưu. `laMacDinh` của ngày = mọi huy chương của ngày đó còn là mặc định (ngày không có huy chương: mặc định). */
export function dungLaiPhieu(ngay: NgayDangKy[], pref: DongNguyenVong[], hc: DongHuyChuong[]): Phieu {
  const ra: Phieu = {};
  for (const d of ngay) {
    const thuTu = pref.filter((x) => x.day_id === d.id).sort((a, b) => a.rank - b.rank).map((x) => x.club_id);
    const m = hc.filter((x) => x.day_id === d.id);
    ra[d.id] = { thuTu, huyChuong: Object.fromEntries(m.map((x) => [x.club_id, x.medal])), laMacDinh: m.every((x) => x.is_default) };
  }
  return ra;
}

/** Bộ đếm chỗ: tỉ lệ 0..1 cho thanh, và `dong` khi đã vượt chỗ (có chữ "Đông", không chỉ màu). */
export function mucCho(chosen: number, capacity: number | null): { tyLe: number; dong: boolean; coChiTieu: boolean } {
  if (!capacity || capacity <= 0) return { tyLe: 0, dong: false, coChiTieu: false };
  return { tyLe: Math.min(1, chosen / capacity), dong: chosen > capacity, coChiTieu: true };
}

/** Một dòng ngày đã đủ để nộp chưa, theo đúng nghĩa của người dùng: bao nhiêu CLB đã chọn. */
export const soDaChon = (p: Phieu) => Object.values(p).reduce((n, t) => n + t.thuTu.length, 0);

/** Hạn đóng cổng: số ngày/giờ còn lại (không dùng màu đỏ ở giao diện). Hết hạn: `null`. */
export function conLai(closesAt: string | null, bay: Date): { ngay: number; gio: number } | null {
  if (!closesAt) return null;
  const ms = new Date(closesAt).getTime() - bay.getTime();
  if (!Number.isFinite(ms) || ms <= 0) return null;
  const gio = Math.floor(ms / 3_600_000);
  return { ngay: Math.floor(gio / 24), gio: gio % 24 };
}

export type DonViDem = "ngay" | "gio" | "phut";
/** Hai đơn vị lớn nhất còn lại: ngày và giờ; dưới một ngày thì giờ và phút; dưới một giờ thì chỉ phút (ít nhất 1). Hết hạn: null. */
export function demNguoc(closesAt: string | null, bay: Date): { donVi: DonViDem; so: number }[] | null {
  const c = conLai(closesAt, bay);
  if (!c) return null;
  if (c.ngay > 0) return [{ donVi: "ngay", so: c.ngay }, { donVi: "gio", so: c.gio }];
  const phut = Math.floor((Date.parse(closesAt!) - bay.getTime()) / 60_000) % 60;
  return c.gio > 0 ? [{ donVi: "gio", so: c.gio }, { donVi: "phut", so: phut }] : [{ donVi: "phut", so: Math.max(1, phut) }];
}
