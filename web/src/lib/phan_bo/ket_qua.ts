/**
 * C1: hàm THUẦN nối kết quả của động cơ kiosk (mã học sinh, nhãn buổi, mã CLB001...) về id của web, và đọc lại các lần xếp.
 * Động cơ chạy ở `web/api/phan_bo/chay.py`; ghi vào Neon chỉ qua hàm SQL chỉ-dịch-vụ `ghi_lan_xep` (xem `chay.ts`).
 */
import { createHash } from "node:crypto";
import type { NguonXuat } from "../hoc_ky/du_lieu";
import { maClbXuat } from "../hoc_ky/du_lieu";
import type { GiaiDoan } from "../hoc_ky/giai_doan";

/** Giai đoạn được xếp (thử) và chọn lần xếp: sau khi đóng cổng, trước khi công bố. Khớp `app.kiem_tra_xep` trong SQL. */
export const GIAI_DOAN_XEP: readonly GiaiDoan[] = ["CLOSED", "DEMAND_REVIEW", "ALLOCATED"];
export const coTheXep = (g: GiaiDoan) => GIAI_DOAN_XEP.includes(g);

export interface LyDoDongCo {
  student_id: string; buoi: string; club_id: string; rank: number | null; outcome: string; reason: string;
  waitlist_pos: number | null; cau: string;
  /** C2: số cho câu lý do (điểm chuẩn CLB, điểm của chính em, số em hoà, số chỗ cuối). Không có số bốc thăm của em khác. */
  cut_score?: number | null; diem_em?: number | null; n_hoa?: number | null; k_cho?: number | null;
}

/** `data` của `/api/phan_bo/chay`. rows: [mã HS, buổi, mã CLB, tier, hạng nguyện vọng, vòng]. */
export interface KetQuaDongCo {
  seed: number; run_id: number; sha256: string;
  rows: [string, string, string | null, string | null, number | null, number | null][];
  stb: [string, number | null][];
  ly_do: LyDoDongCo[];
  /** DT7: mã buổi chuẩn của động cơ -> nhãn buổi gốc của trường. */
  nhan_buoi?: Record<string, string>;
  /** BM4: gói ẩn danh để ai cũng chạy lại được động cơ (đầu vào ẩn danh, kết quả ẩn danh, băm kết quả). */
  goi_tu_kiem?: { du_lieu: Record<string, unknown>; ket_qua: unknown[]; bam_ket_qua: string };
}

export interface DongLyDo {
  club_id: string; rank: number | null; outcome: string; reason: string; waitlist_pos: number | null; cau: string;
  cut_score: number | null; diem_em: number | null; n_hoa: number | null; k_cho: number | null;
}

/** Số hữu hạn hoặc null (dữ liệu từ hàm Python, không tin mù). */
const so = (x: unknown): number | null => (typeof x === "number" && Number.isFinite(x) ? x : null);

/** Một dòng gửi `ghi_lan_xep`: một học sinh x một buổi. */
export interface DongGhi {
  membership_id: string; day_id: string; club_id: string | null; rank: number | null; tier: string | null; round: number | null;
  lottery_no: number | null; reason: string; lines: DongLyDo[];
}

/** Bảng đổi mã của động cơ -> id web (mã -> uuid). */
export interface BanDo { hs: Map<string, string>; ngay: Map<string, string>; clb: Map<string, string> }

export function banDoTuNguon(n: Pick<NguonXuat, "buoi" | "clb" | "hocSinh">): BanDo {
  return {
    hs: new Map(n.hocSinh.map((h) => [h.student_code ?? h.id, h.id])),
    ngay: new Map(n.buoi.map((b) => [b.label, b.id])),
    clb: new Map([...maClbXuat(n)].map(([id, ma]) => [ma, id])),
  };
}

/** sha256 hex của JSON đầu vào (ghi kèm lần xếp: hai lần cùng dấu = cùng dữ liệu đăng ký). */
export const bamDauVao = (duLieu: unknown) => createHash("sha256").update(JSON.stringify(duLieu)).digest("hex");

const CAU_TOI_DA = 600;
const cat = (s: string) => (s.length > CAU_TOI_DA ? s.slice(0, CAU_TOI_DA - 1) + "…" : s);

/**
 * Kết quả động cơ -> mỗi học sinh x mỗi buổi đúng một dòng. Em không có dòng ở một buổi = chưa xếp (club_id null).
 * Câu lý do chính: câu của dòng ACCEPTED/FALLBACK đúng CLB được xếp, không có thì câu đầu tiên. Mã lạ -> lỗi (không ghi nửa vời).
 */
export function ghepKetQua(kq: KetQuaDongCo, bd: BanDo): { ok: true; rows: DongGhi[] } | { ok: false; code: string } {
  // DT7: động cơ trả mã buổi chuẩn (`thu_3`), bản đồ tra theo nhãn gốc («Thứ Ba»)
  const nhan = (b: string) => kq.nhan_buoi?.[b] ?? b;
  const stb = new Map(kq.stb.map(([ma, so]) => [ma, so]));
  const xep = new Map<string, KetQuaDongCo["rows"][number]>();
  for (const r of kq.rows) {
    if (!bd.hs.has(r[0]) || !bd.ngay.has(nhan(r[1])) || (r[2] !== null && !bd.clb.has(r[2]))) return { ok: false, code: "du_lieu_sai" };
    xep.set(`${r[0]}\u0000${nhan(r[1])}`, r);
  }
  const lyDo = new Map<string, DongLyDo[]>();
  for (const l of kq.ly_do) {
    const clb = bd.clb.get(l.club_id);
    if (!clb) continue;
    const k = `${l.student_id}\u0000${nhan(l.buoi)}`;
    lyDo.set(k, [...(lyDo.get(k) ?? []), {
      club_id: clb, rank: so(l.rank), outcome: l.outcome, reason: l.reason, waitlist_pos: so(l.waitlist_pos), cau: cat(l.cau ?? ""),
      cut_score: so(l.cut_score), diem_em: so(l.diem_em), n_hoa: so(l.n_hoa), k_cho: so(l.k_cho),
    }]);
  }
  const rows: DongGhi[] = [];
  for (const [ma, membership] of bd.hs) {
    for (const [nhan, ngay] of bd.ngay) {
      const k = `${ma}\u0000${nhan}`;
      const r = xep.get(k);
      const clb = r && r[2] !== null ? bd.clb.get(r[2]) ?? null : null;
      const lines = lyDo.get(k) ?? [];
      const chinh = lines.find((l) => l.club_id === clb && (l.outcome === "ACCEPTED" || l.outcome === "FALLBACK")) ?? lines[0];
      rows.push({
        membership_id: membership, day_id: ngay, club_id: clb, rank: r?.[4] ?? null, tier: r?.[3] ?? null, round: r?.[5] ?? null,
        lottery_no: stb.get(ma) ?? null, reason: chinh?.cau ?? "", lines,
      });
    }
  }
  return { ok: true, rows };
}

export interface ThongKe {
  so_dong: number; so_hoc_sinh: number; nv1: number; nv2_3: number; da_xep: number; tu_do_thay: number; chua_xep: number; ty_le_nv1: number;
}
/** AU1: số lượt vào nguyện vọng 4 trở đi (tối đa 10). `stats` chỉ đếm NV 1 và 2-3, nên phần này là phần còn lại, tính được cả cho lần xếp cũ. */
export const nguyenVongSau = (s: Pick<ThongKe, "so_dong" | "nv1" | "nv2_3" | "tu_do_thay" | "chua_xep">) =>
  Math.max(0, s.so_dong - s.nv1 - s.nv2_3 - s.tu_do_thay - s.chua_xep);
export interface LanXep { id: string; seed: number; input_hash: string; result_hash: string; stats: ThongKe; created_at: string; chosen_at: string | null }

/** Số dòng (học sinh x buổi) có CLB khác nhau giữa hai lần xếp. */
export function soDoiCho(a: { membership_id: string; day_id: string; club_id: string | null }[], b: typeof a): number {
  const m = new Map(a.map((x) => [`${x.membership_id}:${x.day_id}`, x.club_id]));
  let n = 0;
  for (const x of b) if (m.get(`${x.membership_id}:${x.day_id}`) !== x.club_id) n++;
  return n;
}
