/**
 * BS2: phần THUẦN của xếp vòng 2 (không mạng, không `server-only`, kiểm thử được): dựng đầu vào cho động cơ và chọn dòng để ghi.
 * Độ ưu tiên chỉ lấy từ điểm, huy chương em tự chọn và số bốc thăm; không dùng kết quả vòng 1 hay hạng nguyện vọng.
 */
import type { NguonXuat } from "../hoc_ky/du_lieu";
import type { DongGhi } from "./ket_qua";

export interface DauVaoVong2 {
  seed: number; base_run_id: string; dau_van_tay: string;
  chi_tieu: { club_id: string; con_lai: number }[];
  du_dieu_kien: { membership_id: string; day_id: string }[];
  nguyen_vong: { membership_id: string; day_id: string; club_id: string; rank: number }[];
  so_boc_tham: { membership_id: string; lottery_no: number | null }[];
}

/**
 * Nguồn xuất của vòng 2 (hàm thuần): cùng học sinh, CLB còn chỗ với sức chứa = chỗ còn lại, nguyện vọng = danh sách vòng 2
 * của (em, buổi) CÒN đủ điều kiện. Danh sách cũ của em đã có chỗ (vd. nộp rồi nhận lời mời C6) bị bỏ: nếu để lại, động cơ xếp em
 * vào chỗ trống rồi `chonDongGhi` bỏ dòng của em, chỗ bị phí và em xếp sau không có chỗ (SUA-BS2 V1; SQL `vong2_dau_vao` cũng lọc).
 */
export function dungNguonVong2(n: NguonXuat, dv: Pick<DauVaoVong2, "chi_tieu" | "nguyen_vong" | "du_dieu_kien">): NguonXuat {
  const conLai = new Map(dv.chi_tieu.map((c) => [c.club_id, c.con_lai]));
  const clb = n.clb
    .filter((c) => c.type === "FREE" || (conLai.get(c.id) ?? 0) > 0)
    .map((c) => (c.type === "FREE" ? c : { ...c, capacity: conLai.get(c.id) ?? 0 }));
  const giu = new Set(clb.map((c) => c.id));
  const phieuCu = new Map(n.phieu.map((p) => [p.membership_id, p.id]));
  const huy = new Map(n.huyChuong.map((m) => [`${m.registration_id}:${m.club_id}`, m]));
  const idMoi = (ms: string) => `v2:${ms}`;
  const duDk = new Set(dv.du_dieu_kien.map((e) => `${e.membership_id}:${e.day_id}`));
  const nv = dv.nguyen_vong.filter((v) => giu.has(v.club_id) && duDk.has(`${v.membership_id}:${v.day_id}`));
  return {
    ...n,
    clb,
    phieu: n.hocSinh.map((h) => ({ id: idMoi(h.id), membership_id: h.id })),
    nguyenVong: nv.map((v) => ({ registration_id: idMoi(v.membership_id), day_id: v.day_id, club_id: v.club_id, rank: v.rank })),
    // Huy chương em đã chọn ở vòng 1 cho đúng CLB đó (đầu vào của em, không phải kết quả) được giữ; CLB mới thì không có huy chương.
    huyChuong: nv.flatMap((v) => {
      const cu = huy.get(`${phieuCu.get(v.membership_id) ?? ""}:${v.club_id}`);
      return cu ? [{ registration_id: idMoi(v.membership_id), club_id: v.club_id, medal: cu.medal, is_default: cu.is_default }] : [];
    }),
  };
}

/**
 * Chọn các dòng cần ghi: đúng (em, buổi) đủ điều kiện. Em được xếp vào CLB trong danh sách vòng 2 (có hạng) thì giữ; mọi kết quả khác
 * (chưa có chỗ, hoặc động cơ đẩy sang CLB tự do ngoài nguyện vọng) ghi là chưa xếp: "xếp ngoài nguyện vọng" chưa thuộc phạm vi (Needs Truong).
 * Số bốc thăm động cơ phải trùng số vòng 1, không thì từ chối cả lần xếp.
 */
export function chonDongGhi(rows: DongGhi[], dv: Pick<DauVaoVong2, "du_dieu_kien" | "nguyen_vong" | "so_boc_tham">):
  { ok: true; rows: DongGhi[] } | { ok: false; code: string } {
  const theoKhoa = new Map(rows.map((r) => [`${r.membership_id}:${r.day_id}`, r]));
  const trongDs = new Map(dv.nguyen_vong.map((v) => [`${v.membership_id}:${v.day_id}:${v.club_id}`, v.rank]));
  const so = new Map(dv.so_boc_tham.map((s) => [s.membership_id, s.lottery_no]));
  const ra: DongGhi[] = [];
  for (const e of dv.du_dieu_kien) {
    const r = theoKhoa.get(`${e.membership_id}:${e.day_id}`);
    if (!r) return { ok: false, code: "du_lieu_sai" };
    if (r.lottery_no === null || r.lottery_no !== so.get(e.membership_id)) return { ok: false, code: "vong_2_stb_lech" };
    const hang = r.club_id ? trongDs.get(`${e.membership_id}:${e.day_id}:${r.club_id}`) : undefined;
    if (r.club_id && hang !== undefined && r.rank === hang) ra.push(r);
    else ra.push({ ...r, club_id: null, rank: null, reason: "" });
  }
  return { ok: true, rows: ra };
}

