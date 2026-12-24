/**
 * Dựng JSON đăng ký `dinhDang` 1 — đúng dạng `dk2_so_nhap.tu_ban_mau` đọc và `dk_xuat_ban_mau` của kiosk xuất.
 * KHÔNG ghi xlsx ở đây: một nguồn sự thật cho định dạng Sổ nhập là `so_nhap.py`; phía Python
 * (`web/api/so_nhap/xuat.py`) đổi JSON này thành `SO_NHAP_CLB.xlsx` qua mã kiosk.
 */
import type { Medal } from "./huy_chuong";

export type LoaiClbWeb = "FREE" | "LIMITED" | "SELECTIVE";

export interface ClbXuat {
  code: string;
  name: string;
  day: string;
  type: LoaiClbWeb;
  /** FREE: bị bỏ khi xuất (null). */
  capacity: number | null;
  floorScore: number | null;
  room: string | null;
  roomCapacity: number | null;
}

export interface NguyenVongXuat {
  day: string;
  club: string;
  takesChallenge: boolean;
  score: number | null;
  medal: Medal | null;
}

export interface HocSinhXuat {
  code: string;
  name: string;
  className: string;
  /** Theo thứ tự em xếp trong từng ngày. */
  preferences: NguyenVongXuat[];
}

export interface DauVaoXuat {
  days: string[];
  clubs: ClbXuat[];
  students: HocSinhXuat[];
  /** DR1: chỗ giữ trước, theo mã Sổ nhập (CLB, học sinh). */
  giuCho?: { clb: string; hs: string }[];
}

const TEN_LOAI: Record<LoaiClbWeb, string> = { FREE: "Tự do", LIMITED: "Giới hạn", SELECTIVE: "Tuyển chọn" };
const TEN_HUY_CHUONG: Record<Medal, string> = { GOLD: "Vàng", SILVER: "Bạc", BRONZE: "Đồng" };

/** So sánh theo điểm mã, như thứ tự nhị phân của SQLite ở kiosk (`ORDER BY lop, student_id`). */
const so = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export function dungBanMau(d: DauVaoXuat) {
  const thuTuNgay = new Map(d.days.map((x, i) => [x, i]));
  const ngayCua = new Map(d.clubs.map((c) => [c.code, c.day]));
  const clb = [...d.clubs]
    .sort((a, b) => (thuTuNgay.get(a.day) ?? 1e9) - (thuTuNgay.get(b.day) ?? 1e9) || so(a.name, b.name))
    .map((c) => ({
      ma: c.code,
      ten: c.name,
      buoi: c.day,
      loai: TEN_LOAI[c.type],
      chiTieu: c.type === "FREE" ? null : c.capacity,
      diemSan: c.type === "SELECTIVE" ? c.floorScore : null,
      phong: c.room,
      sucChuaPhong: c.roomCapacity,
    }));
  const hocSinh = [...d.students]
    .sort((a, b) => so(a.className, b.className) || so(a.code, b.code))
    .map((s) => ({
      ma: s.code,
      hoTen: s.name,
      lop: s.className,
      // Một dãy: ngày theo thứ tự của kỳ, trong ngày giữ thứ tự em xếp (sắp ổn định).
      nv: s.preferences
        .map((p, i) => ({ p, i }))
        .sort(
          (a, b) =>
            (thuTuNgay.get(ngayCua.get(a.p.club) ?? a.p.day) ?? 1e9) -
              (thuTuNgay.get(ngayCua.get(b.p.club) ?? b.p.day) ?? 1e9) || a.i - b.i,
        )
        .map(({ p }) => ({
          clb: p.club,
          thi: p.takesChallenge,
          diem: p.takesChallenge ? p.score : null,
          huyChuong: p.medal ? TEN_HUY_CHUONG[p.medal] : null,
        })),
    }));
  // DR1: không có chỗ giữ thì KHÔNG có khoá `giuCho` (cùng từng byte, cùng băm đầu vào như trước).
  const giuCho = [...new Map((d.giuCho ?? []).map((g) => [`${g.clb}\n${g.hs}`, g])).values()]
    .sort((a, b) => so(a.clb, b.clb) || so(a.hs, b.hs));
  return { dinhDang: 1 as const, buoi: [...d.days], clb, hocSinh, ...(giuCho.length ? { giuCho } : {}) };
}
