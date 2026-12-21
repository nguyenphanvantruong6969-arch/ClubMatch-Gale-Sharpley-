import type { DongLyDo } from "@/lib/phan_bo/ket_qua";

/**
 * C2: câu lý do cho chính học sinh, theo ngôn ngữ của trang. Bản tiếng Việt trùng TỪNG CHỮ với `fa_ly_do.cau_ly_do` của
 * động cơ (test `ly_do.test.ts` so với `tests/fixtures/ly_do_mau.json`, tệp do test Python giữ khớp với động cơ).
 * Chỉ dùng số của chính em và của CLB; không có mã, tên hay số bốc thăm của em khác.
 */
export type Dich = (khoa: string, thamSo?: Record<string, string | number>) => string;

/** 12.0 -> "12"; 7.5 -> "7.5"; tối đa 2 chữ số thập phân (như `_so` của động cơ). */
export function soGon(x: number | null | undefined): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return "";
  return Number.isInteger(x) ? String(x) : String(Math.round(x * 100) / 100);
}

export type DongCauLyDo = Pick<DongLyDo, "rank" | "outcome" | "reason" | "waitlist_pos" | "cut_score" | "diem_em" | "n_hoa" | "k_cho">;

/** Khoá dịch (trong `ketQua.lyDo`) và tham số cho một dòng. Mã lạ -> `khac`. */
export function khoaLyDo(l: DongCauLyDo, clb: string): [string, Record<string, string | number>] {
  if (l.outcome === "ACCEPTED") return l.rank ? ["vao", { clb, nv: l.rank }] : ["vaoKhongHang", { clb }];
  switch (l.reason) {
    case "SCORE":
      return l.cut_score !== null && l.diem_em !== null
        ? ["diem", { clb, chuan: soGon(l.cut_score), diem: soGon(l.diem_em) }]
        : ["diemKhongSo", { clb }];
    case "MEDAL":
      return l.diem_em === null ? ["huyChuong", { clb }] : ["huyChuongBangDiem", { clb }];
    case "RESERVED":
      return ["giuCho", { clb }];
    case "LOTTERY":
      return l.waitlist_pos
        ? ["bocThamCho", { n: l.n_hoa ?? 0, k: l.k_cho ?? 0, vt: l.waitlist_pos }]
        : ["bocTham", { n: l.n_hoa ?? 0, k: l.k_cho ?? 0 }];
    case "BELOW_PASS":
      return ["chuaDat", { clb, moc: soGon(l.cut_score) }];
    case "NOT_ATTEMPTED":
      return ["chuaLam", { clb }];
    case "CLUB_CLOSED":
      return ["dongClb", { clb }];
    case "KHONG_DANG_KY":
      return ["khongDangKy", { clb }];
    case "HET_NGUYEN_VONG":
      return ["hetNguyenVong", { clb }];
    default:
      return ["khac", {}];
  }
}

export function cauLyDo(t: Dich, l: DongCauLyDo, clb: string): string {
  const [k, v] = khoaLyDo(l, clb);
  return t(`lyDo.${k}`, v);
}

/** Nhãn ngắn cạnh mỗi CLB: vào được, CLB Tự do, đứng chờ thứ n, chưa vào, CLB không mở. */
export type TrangThaiDong = "vao" | "tuDo" | "cho" | "chuaVao" | "khongMo";
export function trangThaiDong(l: Pick<DongLyDo, "outcome" | "reason" | "waitlist_pos">): TrangThaiDong {
  if (l.outcome === "ACCEPTED") return "vao";
  if (l.outcome === "FALLBACK") return "tuDo";
  if (l.reason === "CLUB_CLOSED" || l.outcome === "REMOVED") return "khongMo";
  if (l.waitlist_pos) return "cho";
  return "chuaVao";
}

/** Thứ tự hiển thị các dòng của một buổi: theo nguyện vọng, dòng Tự do (không hạng) cuối. */
export function sapDong<T extends Pick<DongLyDo, "rank">>(ds: readonly T[]): T[] {
  return [...ds].sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9));
}

/**
 * UX2: các dòng của những nguyện vọng CAO HƠN chỗ em được xếp (hạng nhỏ hơn), theo thứ tự nguyện vọng. Chưa có chỗ hoặc vào CLB
 * Tự do (không hạng): mọi nguyện vọng có hạng. Dòng đã vào, dòng không hạng và nguyện vọng thấp hơn bị bỏ.
 */
export function lyDoCaoHon<T extends Pick<DongLyDo, "rank" | "outcome" | "club_id">>(x: { club_id: string | null; rank: number | null; lines: readonly T[] }): T[] {
  const tran = x.club_id && x.rank ? x.rank : Infinity;
  return sapDong(x.lines.filter((l) => l.rank !== null && l.rank < tran && l.outcome !== "ACCEPTED"));
}
