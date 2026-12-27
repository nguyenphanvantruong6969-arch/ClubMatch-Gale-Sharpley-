/**
 * NK1: viết nhật ký bằng lời thường. CHỈ đổi cách HIỆN — dòng đã lưu trong `audit_log` không đổi (và không đổi được).
 * Ẩn cột nội bộ và cột trống, đổi mã người / câu lạc bộ / học kỳ thành tên, giờ ISO thành giờ Việt Nam, mã trạng thái thành chữ.
 */
import { chonTheoDanhSach, type Rest } from "../db/rest";
import { gioVnDayDu, soSanh, type DongNhatKy, type KieuDoi } from "./nhat_ky";

/** Mã (uuid) -> tên người đọc được. */
export type Ten = Record<string, string>;

export type GiaTri =
  | { loai: "chu"; chu: string }
  | { loai: "ma"; cot: string; ma: string }
  | { loai: "thu"; so: number }
  | { loai: "nhan"; khoa: "co" | "khong" | "trong" | "daXoa" | "caiDat" | "daDoi" };

export interface DongDoc { khoa: string; kieu: KieuDoi; truoc: GiaTri | null; sau: GiaTri | null }

/** Cột chỉ để máy dùng: không nói gì cho người đọc. */
const AN = new Set(["id", "org_id", "ma_bam", "phien_ban_pepper", "input_hash"]);
/** Cột giữ mã cố định, có chữ trong `nhatKy.giaTri.<cột>.<mã>`. */
export const COT_MA = new Set(["role", "status", "phase", "type", "kind", "loai", "trang_thai", "pham_vi", "source", "vai", "vai_tro"]);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LUC = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}(:?\d{2})?)$/;
const NGAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAI = 160;

const cat = (s: string) => (s.length > DAI ? `${s.slice(0, DAI)}…` : s);
const laDoiTuong = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const rong = (v: unknown) => v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0) || (laDoiTuong(v) && Object.keys(v).length === 0);
/** "dd/MM/yyyy HH:mm" giờ Việt Nam. */
const gio = (iso: string) => gioVnDayDu(iso).slice(0, 16);
const chu = (s: string): GiaTri => ({ loai: "chu", chu: cat(s) });

/** Một giá trị -> thứ hiện được. `null` = không có gì để hiện (mã không còn tên). */
function doc(cot: string, v: unknown, ten: Ten): GiaTri | null {
  if (rong(v)) return { loai: "nhan", khoa: "trong" };
  if (typeof v === "boolean") return { loai: "nhan", khoa: v ? "co" : "khong" };
  if (typeof v === "number") return cot === "weekday" && v >= 1 && v <= 7 ? { loai: "thu", so: v } : chu(String(v));
  if (Array.isArray(v)) {
    if (v.some((x) => typeof x === "object" && x !== null)) return { loai: "nhan", khoa: "caiDat" };
    const ds = v.map((x) => (typeof x === "string" && UUID.test(x) ? ten[x] : String(x))).filter(Boolean);
    return ds.length ? chu(ds.join(", ")) : null;
  }
  if (typeof v === "object") return { loai: "nhan", khoa: "caiDat" };
  const s = String(v);
  if (UUID.test(s)) return ten[s] ? chu(ten[s]) : null;
  if (LUC.test(s)) return gio(s) ? chu(gio(s)) : chu(s);
  const n = NGAY.exec(s);
  if (n) return chu(`${n[3]}/${n[2]}/${n[1]}`);
  return COT_MA.has(cot) ? { loai: "ma", cot, ma: s } : chu(s);
}

/** Các dòng thay đổi của một mục nhật ký, đã bỏ cột nội bộ, cột trống và giờ trùng với giờ của chính mục đó. */
export function docThayDoi(d: DongNhatKy, ten: Ten): DongDoc[] {
  const truocGoc = laDoiTuong(d.before) ? d.before : {};
  const sauGoc = laDoiTuong(d.after) ? d.after : {};
  const ra: DongDoc[] = [];
  for (const x of soSanh(d.before, d.after)) {
    if (AN.has(x.khoa)) continue;
    const b = truocGoc[x.khoa], a = sauGoc[x.khoa];
    if (x.kieu === "doi") {
      if (x.khoa === "updated_at" || (rong(a) && rong(b))) continue;
      if (laDoiTuong(a) || laDoiTuong(b)) { ra.push({ khoa: x.khoa, kieu: "doi", truoc: null, sau: { loai: "nhan", khoa: "daDoi" } }); continue; }
      const daXoa: GiaTri = { loai: "nhan", khoa: "daXoa" };
      ra.push({ khoa: x.khoa, kieu: "doi", truoc: doc(x.khoa, b, ten) ?? daXoa, sau: doc(x.khoa, a, ten) ?? daXoa });
      continue;
    }
    const v = x.kieu === "them" ? a : b;
    if (rong(v) || (typeof v === "string" && LUC.test(v) && Math.abs(Date.parse(v) - Date.parse(d.at)) < 1000)) continue;
    const g = doc(x.khoa, v, ten);
    if (!g) continue;
    ra.push({ khoa: x.khoa, kieu: x.kieu, truoc: x.kieu === "xoa" ? g : null, sau: x.kieu === "them" ? g : null });
  }
  return ra;
}

/** Tên của thứ mà mục nhật ký nói về (người, câu lạc bộ, học kỳ…), để đọc dòng tiêu đề là biết. */
export function chuThe(d: DongNhatKy, ten: Ten): string {
  const r = { ...(laDoiTuong(d.before) ? d.before : {}), ...(laDoiTuong(d.after) ? d.after : {}) };
  for (const k of ["full_name", "name", "title", "label", "tieu_de"]) if (typeof r[k] === "string" && r[k]) return cat(r[k] as string);
  for (const id of [d.entity_id, r.user_id, r.membership_id, r.club_id, r.term_id]) if (typeof id === "string" && ten[id]) return cat(ten[id]);
  return "";
}

/** Mọi uuid xuất hiện trong các mục của một trang. */
export function gomMa(dong: DongNhatKy[]): string[] {
  const ra = new Set<string>();
  const nhat = (v: unknown) => { if (typeof v === "string" && UUID.test(v)) ra.add(v); };
  for (const d of dong) {
    nhat(d.actor_id);
    nhat(d.entity_id);
    for (const r of [d.before, d.after]) {
      if (!laDoiTuong(r)) continue;
      for (const [k, v] of Object.entries(r)) {
        if (AN.has(k)) continue;
        if (Array.isArray(v)) v.forEach(nhat); else nhat(v);
      }
    }
  }
  return [...ra];
}

/**
 * Tra tên cho các mã của một trang, bằng đúng quyền của người đang xem (RLS). Đọc hỏng bảng nào thì bỏ qua bảng đó:
 * trang vẫn mở, chỉ thiếu tên.
 */
export async function docTen(rest: Rest, orgId: string, dong: DongNhatKy[]): Promise<Ten> {
  const ten: Ten = {};
  const ma = gomMa(dong);
  if (!ma.length) return ten;
  const doc = async <T>(bang: string, cot: string, query: string, ds: readonly string[] = ma): Promise<T[]> => {
    const r = await chonTheoDanhSach<T>(rest, bang, cot, ds, query);
    return r.ok ? r.data ?? [] : [];
  };
  // Tên nằm ngay trong nhật ký (kể cả của thứ đã bị xoá); bảng đang sống ghi đè ở dưới.
  for (const d of dong) {
    const r = laDoiTuong(d.after) ? d.after : laDoiTuong(d.before) ? d.before : null;
    const n = r && ["full_name", "name", "title", "label"].map((k) => r[k]).find((v) => typeof v === "string" && v);
    if (d.entity_id && typeof n === "string") ten[d.entity_id] = n;
  }
  const [clb, ky, buoi, nhom, thuThach, thanhVien, dsId] = await Promise.all([
    doc<{ id: string; name: string }>("club", "id", "select=id,name"),
    doc<{ id: string; name: string }>("term", "id", "select=id,name"),
    doc<{ id: string; label: string }>("session_day", "id", "select=id,label"),
    doc<{ id: string; name: string }>("reserve_group", "id", "select=id,name"),
    doc<{ id: string; title: string }>("challenge", "id", "select=id,title"),
    doc<{ id: string; user_id: string | null }>("membership", "id", `org_id=eq.${orgId}&select=id,user_id`),
    doc<{ id: string; full_name: string; claimed_by: string | null }>("roster_entry", "id", `org_id=eq.${orgId}&select=id,full_name,claimed_by`),
  ]);
  for (const x of [...clb, ...ky, ...nhom]) if (x.name) ten[x.id] = x.name;
  for (const x of buoi) if (x.label) ten[x.id] = x.label;
  for (const x of thuThach) if (x.title) ten[x.id] = x.title;
  for (const x of dsId) if (x.full_name) ten[x.id] = x.full_name;

  // Người: hồ sơ, rồi danh sách trường (GL4), rồi tên hoặc email của nhân sự.
  const nguoi = [...new Set([...ma.filter((m) => !ten[m]), ...thanhVien.map((m) => m.user_id).filter((u): u is string => Boolean(u))])];
  const [hoSo, ds] = await Promise.all([
    doc<{ user_id: string; full_name: string }>("profile", "user_id", "select=user_id,full_name", nguoi),
    doc<{ claimed_by: string; full_name: string }>("roster_entry", "claimed_by", `org_id=eq.${orgId}&select=claimed_by,full_name`, nguoi),
  ]);
  for (const x of ds) if (x.full_name) ten[x.claimed_by] = x.full_name;
  for (const x of hoSo) if (x.full_name) ten[x.user_id] = x.full_name;
  const nhanSu = await rest.rpc<{ user_id: string; ten: string }[]>("ten_nhan_su", { p_org: orgId });
  if (nhanSu.ok && Array.isArray(nhanSu.data)) for (const x of nhanSu.data) if (x.ten && !ten[x.user_id]) ten[x.user_id] = x.ten;
  for (const m of thanhVien) if (m.user_id && ten[m.user_id]) ten[m.id] = ten[m.user_id];
  return ten;
}
