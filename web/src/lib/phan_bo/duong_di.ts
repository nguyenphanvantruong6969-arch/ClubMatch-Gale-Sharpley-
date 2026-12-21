import type { DongKetQua } from "@/lib/phan_bo/cua_toi";
import { sapDong } from "@/lib/phan_bo/ly_do";

/**
 * PX6: "Vì sao em vào CLB này?". Đường đi của MỘT học sinh trong MỘT buổi, dựng chỉ từ dòng kết quả mà trang kết quả
 * đã đọc dưới RLS (`allocation_result.lines`, `lottery_no`). Không đọc bảng mới, không tính lại xếp chỗ.
 * Thứ tự nguyện vọng chỉ để TRÌNH BÀY (thuật toán đề nghị theo thứ tự đó); không dùng làm độ ưu tiên (bất biến 2).
 */
export type KieuBuoc =
  | "vao" | "tuDo" | "diem" | "bocTham" | "huyChuong" | "giuCho" | "chuaDat" | "chuaLam" | "dongClb" | "khongXet" | "khac";

export interface Buoc {
  rank: number | null;
  club: string;
  kieu: KieuBuoc;
  /** Điểm chuẩn của CLB và điểm của em (kiểu "diem", "chuaDat"). */
  chuan: number | null;
  diem: number | null;
  /** Bằng n bạn ở mọi tiêu chí, tranh k chỗ cuối (kiểu "bocTham"); soBocTham là số của em. */
  n: number | null;
  k: number | null;
  soBocTham: number | null;
  viTriCho: number | null;
}
export interface DuongDi {
  buoc: Buoc[];
  vao: string | null;
  soBocTham: number | null;
}

const THEO_LY_DO: Record<string, KieuBuoc> = {
  SCORE: "diem", LOTTERY: "bocTham", MEDAL: "huyChuong", RESERVED: "giuCho",
  BELOW_PASS: "chuaDat", NOT_ATTEMPTED: "chuaLam", CLUB_CLOSED: "dongClb",
};

export function duongDi(x: DongKetQua): DuongDi {
  const dong = sapDong(x.lines);
  const dich = dong.find((l) => l.outcome === "ACCEPTED" || l.outcome === "FALLBACK");
  const hangVao = dich?.outcome === "ACCEPTED" ? dich.rank : null;
  const buoc = dong.map((l): Buoc => {
    let kieu: KieuBuoc;
    if (l.outcome === "ACCEPTED") kieu = "vao";
    else if (l.outcome === "FALLBACK") kieu = "tuDo";
    else if (hangVao !== null && l.rank !== null && l.rank > hangVao) kieu = "khongXet";
    else kieu = THEO_LY_DO[l.reason] ?? "khac";
    return {
      rank: l.rank, club: l.club_id, kieu, chuan: l.cut_score, diem: l.diem_em, n: l.n_hoa, k: l.k_cho,
      soBocTham: kieu === "bocTham" ? x.lottery_no : null, viTriCho: l.waitlist_pos,
    };
  });
  return { buoc, vao: x.club_id, soBocTham: x.lottery_no };
}
