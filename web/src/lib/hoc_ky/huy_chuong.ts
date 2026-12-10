/**
 * Huy chương của một học sinh trong MỘT ngày (FA_DAA_VISION §6.1).
 *
 * Ngoại lệ bất biến 2 (CLAUDE.md, D2): mặc định huy chương suy từ thứ tự nguyện vọng CHỈ ở lớp đăng ký này,
 * và chỉ hợp lệ vì học sinh đổi được MỌI cách đặt (`hoanDoi`; test duyệt cả 6 cách với 3 CLB).
 * Khoá ưu tiên của bộ xếp chỉ đọc huy chương đã lưu, không đọc thứ hạng.
 */

export type Loai = "FREE" | "LIMITED" | "SELECTIVE";
export type Medal = "GOLD" | "SILVER" | "BRONZE";

export const MEDAL_POINTS: Record<Medal, number> = { GOLD: 60, SILVER: 30, BRONZE: 10 };
const THU_TU: Medal[] = ["GOLD", "SILVER", "BRONZE"];

export interface TrangThaiNgay {
  /** Danh sách nguyện vọng của ngày, theo thứ tự em xếp. */
  thuTu: string[];
  /** clubId → huy chương; CLB không có huy chương thì không có khoá. */
  huyChuong: Record<string, Medal>;
  /** true = chưa từng chỉnh tay → tự cập nhật khi đổi thứ tự. */
  laMacDinh: boolean;
}

type LoaiCua = (clubId: string) => Loai;

function deriveMacDinh(thuTu: string[], loaiCua: LoaiCua): Record<string, Medal> {
  const ra: Record<string, Medal> = {};
  let k = 0;
  for (const id of thuTu) {
    if (loaiCua(id) === "FREE") continue;
    if (k >= THU_TU.length) break;
    ra[id] = THU_TU[k++];
  }
  return ra;
}

export function macDinh(thuTu: string[], loaiCua: LoaiCua): TrangThaiNgay {
  const ds = [...new Set(thuTu)];
  return { thuTu: ds, huyChuong: deriveMacDinh(ds, loaiCua), laMacDinh: true };
}

export interface KetQuaHoanDoi {
  ok: boolean;
  trangThai: TrangThaiNgay;
}

/**
 * Đổi chỗ huy chương giữa hai CLB trong danh sách. CLB đích chưa có huy chương thì huy chương CHUYỂN sang.
 * CLB Tự do hoặc CLB ngoài danh sách: từ chối, trạng thái giữ nguyên.
 */
export function hoanDoi(t: TrangThaiNgay, a: string, b: string, loaiCua: LoaiCua): KetQuaHoanDoi {
  const hopLe = (id: string) => t.thuTu.includes(id) && loaiCua(id) !== "FREE";
  if (a === b || !hopLe(a) || !hopLe(b)) return { ok: false, trangThai: t };
  const hc = { ...t.huyChuong };
  const ma = hc[a];
  const mb = hc[b];
  // Hai CLB đều chưa có huy chương: không có gì để đổi, KHÔNG coi là chỉnh tay (giữ khả năng tự suy lại khi đổi thứ tự).
  if (!ma && !mb) return { ok: true, trangThai: t };
  delete hc[a];
  delete hc[b];
  if (mb) hc[a] = mb;
  if (ma) hc[b] = ma;
  return { ok: true, trangThai: { ...t, huyChuong: hc, laMacDinh: false } };
}

export interface KetQuaDoiThuTu {
  trangThai: TrangThaiNgay;
  /** Đã chỉnh tay và thứ tự đổi: hiển thị nhắc nhẹ (không đổi huy chương). */
  nhac: boolean;
}

/** Đổi thứ tự nguyện vọng (hoặc thêm/bớt CLB). Còn mặc định → suy lại; đã chỉnh tay → giữ, không dồn. */
export function doiThuTu(t: TrangThaiNgay, thuTuMoi: string[], loaiCua: LoaiCua): KetQuaDoiThuTu {
  const ds = [...new Set(thuTuMoi)];
  if (t.laMacDinh) {
    return { trangThai: { thuTu: ds, huyChuong: deriveMacDinh(ds, loaiCua), laMacDinh: true }, nhac: false };
  }
  const hc: Record<string, Medal> = {};
  for (const id of ds) if (t.huyChuong[id]) hc[id] = t.huyChuong[id];
  const doi = ds.length !== t.thuTu.length || ds.some((id, i) => id !== t.thuTu[i]);
  return { trangThai: { thuTu: ds, huyChuong: hc, laMacDinh: false }, nhac: doi };
}

/** §6.1: đặt vàng vào CLB Tuyển chọn → hiện câu nhắc "chỉ dùng khi bằng điểm, và chỉ khi em vượt mốc". */
export function nhacVangTuyenChon(t: TrangThaiNgay, loaiCua: LoaiCua): boolean {
  const vang = Object.keys(t.huyChuong).find((id) => t.huyChuong[id] === "GOLD");
  return vang !== undefined && loaiCua(vang) === "SELECTIVE";
}

/**
 * Mọi cách đặt huy chương lên `ids` (đều là CLB không Tự do): chọn min(3, n) CLB và gán vàng/bạc/đồng có thứ tự.
 * 3 CLB → 6 cách; 4 CLB → 24 cách.
 */
export function danhSachCachDat(ids: string[]): Record<string, Medal>[] {
  const k = Math.min(THU_TU.length, ids.length);
  const ra: Record<string, Medal>[] = [];
  const dung = (cu: string[]) => {
    if (cu.length === k) {
      ra.push(Object.fromEntries(cu.map((id, i) => [id, THU_TU[i]])));
      return;
    }
    for (const id of ids) if (!cu.includes(id)) dung([...cu, id]);
  };
  dung([]);
  return ra;
}
