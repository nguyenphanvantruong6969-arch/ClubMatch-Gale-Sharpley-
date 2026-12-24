/**
 * BS2: phần THUẦN của xếp vòng 2 (không mạng, không `server-only`, kiểm thử được): dựng đầu vào cho động cơ và chọn dòng để ghi.
 * Độ ưu tiên chỉ lấy từ điểm, huy chương em tự chọn và số bốc thăm; không dùng kết quả vòng 1 hay hạng nguyện vọng.
 */
import type { NguonXuat } from "../hoc_ky/du_lieu";
import type { DongGhi } from "./ket_qua";

export interface DauVaoVong2 {
  seed: number; base_run_id: string; dau_van_tay: string;
  /** con_lai null = CLB tự do (chỉ có ở doi_clb). */
  chi_tieu: { club_id: string; con_lai: number | null }[];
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
    ...(n.giuCho ? { giuCho: [] } : {}), // DR1: vòng 2 và đổi CLB không giữ chỗ (như trước).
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


/**
 * T1-5 (doi_clb): đầu vào thêm chỗ hiện tại của từng em, số đang giữ và min_members từng CLB, trần số em rời mỗi CLB.
 * `club_id` của du_dieu_kien = CLB em đang học (null: em bị nhả do vắng và admin cho xin).
 */
export interface DauVaoDoiClb extends DauVaoVong2 {
  pham_vi: "doi_clb";
  tran_roi_clb: number | null;
  chi_tieu: { club_id: string; con_lai: number | null; loai: string; dang_giu: number; min_members: number | null }[];
  du_dieu_kien: { membership_id: string; day_id: string; club_id: string | null }[];
}

export type DongGhiDoi = DongGhi & { chan: boolean };

/**
 * Bước chặn sau động cơ (T1-5 L3): trần số em rời mỗi CLB và số thành viên tối thiểu của CLB cũ. Xét người đổi theo số bốc thăm tăng dần
 * (cùng khoá STB, tất định); em làm vượt trần hay làm CLB cũ dưới min_members thì bị chặn: ở lại chỗ cũ (club_id null), `chan` = true.
 * Chỗ em định vào để trống trong lần xếp này (không chuyền cho người khác), nên khi có em bị chặn, nhãn "ổn định" không còn bảo đảm.
 */
export function chanDoiClb(rows: DongGhi[], dv: Pick<DauVaoDoiClb, "du_dieu_kien" | "chi_tieu" | "tran_roi_clb">):
  { rows: DongGhiDoi[]; biChan: number } {
  const cu = new Map(dv.du_dieu_kien.map((e) => [`${e.membership_id}:${e.day_id}`, e.club_id]));
  const clb = new Map(dv.chi_tieu.map((c) => [c.club_id, c]));
  const nguoiDoi = rows
    .filter((r) => r.club_id && cu.get(`${r.membership_id}:${r.day_id}`))
    .sort((a, b) => (a.lottery_no ?? Number.MAX_SAFE_INTEGER) - (b.lottery_no ?? Number.MAX_SAFE_INTEGER)
      || (a.membership_id < b.membership_id ? -1 : a.membership_id > b.membership_id ? 1 : 0) || (a.day_id < b.day_id ? -1 : 1));
  const roi = new Map<string, number>();
  const biChan = new Set<DongGhi>();
  for (const r of nguoiDoi) {
    const x = cu.get(`${r.membership_id}:${r.day_id}`) as string;
    const n = (roi.get(x) ?? 0) + 1;
    const c = clb.get(x);
    const vuotTran = dv.tran_roi_clb !== null && n > dv.tran_roi_clb;
    const duoiToiThieu = !!c && c.min_members !== null && c.dang_giu - n < c.min_members;
    if (vuotTran || duoiToiThieu) biChan.add(r);
    else roi.set(x, n);
  }
  return {
    rows: rows.map((r) => (biChan.has(r) ? { ...r, club_id: null, rank: null, reason: "", chan: true } : { ...r, chan: false })),
    biChan: biChan.size,
  };
}
