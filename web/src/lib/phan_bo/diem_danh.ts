import type { Kq, Rest } from "@/lib/db/rest";

/**
 * D6: điểm danh từng buổi CLB và trả chỗ sau 2 trong 3 buổi vắng không phép. Khớp bảng `attendance_session`,
 * `attendance_mark` và các hàm `clb_diem_danh`, `diem_danh_clb`, `diem_danh`, `tra_cho_do_vang` trong SQL.
 * Không bao giờ tự trả chỗ: giáo viên hoặc admin bấm xác nhận.
 */
export const TRANG_THAI_DD = ["co_mat", "vang", "vang_phep"] as const;
export type TrangThaiDd = (typeof TRANG_THAI_DD)[number];
export const SO_BUOI_XET = 3;
export const NGUONG_VANG = 2;
export const NGAY_LUI_TOI_DA = 120;
/** Số buổi gần nhất hàm `diem_danh_clb` trả kèm. */
export const SO_BUOI_TRA = 6;

export type ClbDiemDanh = { id: string; name: string; day_id: string; so_em: number; so_buoi: number; can_xem: number };
export type DsClbDiemDanh = { term: { id: string; name: string; phase: string }; clb: ClbDiemDanh[] };
export type HsDiemDanh = { membership_id: string; ten: string; ma: string; lop: string; vang_gan_day: number };
export type BuoiDiemDanh = { id: string; ngay: string; diem: Record<string, TrangThaiDd> };
export type DiemDanhClb = {
  term: { id: string; name: string; phase: string };
  clb: { id: string; name: string; day_id: string; buoi: string | null };
  hom_nay: string;
  hoc_sinh: HsDiemDanh[];
  buoi_gan_day: BuoiDiemDanh[];
  /** SV2: buổi đang xem khi nó đã ghi nhưng cũ hơn các buổi trong `buoi_gan_day` (đọc thêm từ bảng). */
  buoi_cu?: BuoiDiemDanh;
};

export const NGAY_ISO = /^\d{4}-\d{2}-\d{2}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function canTraCho(vangGanDay: number): boolean {
  return vangGanDay >= NGUONG_VANG;
}

/** Đọc form điểm danh: mỗi ô `tt_<membership_id>` = một trạng thái. Trả null nếu có ô sai. */
export function docForm(f: Iterable<[string, FormDataEntryValue]>): { membership_id: string; trang_thai: TrangThaiDd }[] | null {
  const ra: { membership_id: string; trang_thai: TrangThaiDd }[] = [];
  for (const [k, v] of f) {
    if (!k.startsWith("tt_")) continue;
    const id = k.slice(3);
    if (!UUID_RE.test(id) || typeof v !== "string" || !(TRANG_THAI_DD as readonly string[]).includes(v)) return null;
    if (ra.some((x) => x.membership_id === id)) return null;
    ra.push({ membership_id: id, trang_thai: v as TrangThaiDd });
  }
  return ra.length > 0 && ra.length <= 500 ? ra : null;
}

/** Buổi đã ghi của một ngày, nếu có. */
export function buoiCua(d: Pick<DiemDanhClb, "buoi_gan_day" | "buoi_cu">, ngay: string): BuoiDiemDanh | undefined {
  return d.buoi_gan_day.find((b) => b.ngay === ngay) ?? (d.buoi_cu?.ngay === ngay ? d.buoi_cu : undefined);
}

/** Giá trị mặc định của mỗi em cho một ngày: đã ghi thì lấy, chưa thì "có mặt". */
export function macDinh(d: Pick<DiemDanhClb, "buoi_gan_day" | "buoi_cu">, ngay: string, membershipId: string): TrangThaiDd {
  return buoiCua(d, ngay)?.diem[membershipId] ?? "co_mat";
}

export type DongCuaEm = { club_id: string; ngay: string; trang_thai: TrangThaiDd };

/** Tóm tắt cho học sinh theo CLB: số buổi mỗi trạng thái và số vắng không phép trong 3 buổi gần nhất. */
export function tomTatCuaEm(dong: DongCuaEm[]): { club_id: string; co_mat: number; vang: number; vang_phep: number; vang_gan_day: number }[] {
  const theo = new Map<string, DongCuaEm[]>();
  for (const d of dong) theo.set(d.club_id, [...(theo.get(d.club_id) ?? []), d]);
  return [...theo.entries()].map(([club_id, ds]) => {
    const sx = [...ds].sort((a, b) => (a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : 0));
    return {
      club_id,
      co_mat: ds.filter((x) => x.trang_thai === "co_mat").length,
      vang: ds.filter((x) => x.trang_thai === "vang").length,
      vang_phep: ds.filter((x) => x.trang_thai === "vang_phep").length,
      vang_gan_day: sx.slice(0, SO_BUOI_XET).filter((x) => x.trang_thai === "vang").length,
    };
  });
}

export function docClbDiemDanh(rest: Rest, termId: string): Promise<Kq<DsClbDiemDanh>> {
  return rest.rpc<DsClbDiemDanh>("clb_diem_danh", { p_term: termId });
}

const ngayCoThat = (ngay: string) => NGAY_ISO.test(ngay) && !Number.isNaN(Date.parse(ngay)) && new Date(ngay).toISOString().startsWith(ngay);

/**
 * Trang điểm danh của một CLB. Hàm SQL chỉ trả 6 buổi gần nhất, nên khi `ngay` cũ hơn thì đọc thêm buổi đó từ bảng (RLS: giáo
 * viên CLB và admin). Không đọc được thì trả lỗi: bảng «có mặt hết» mà bấm Lưu sẽ ghi đè dấu thật.
 */
export async function docDiemDanhClb(rest: Rest, clubId: string, ngay = ""): Promise<Kq<DiemDanhClb>> {
  const r = await rest.rpc<DiemDanhClb>("diem_danh_clb", { p_club: clubId });
  if (!r.ok || !r.data) return r;
  const gan = r.data.buoi_gan_day;
  // Chưa đủ 6 buổi, hoặc ngày không cũ hơn buổi cũ nhất đã trả: không còn buổi nào bị thiếu.
  if (gan.length < SO_BUOI_TRA || !ngayCoThat(ngay) || ngay >= gan[gan.length - 1].ngay) return r;
  const s = await rest.select<{ id: string }>("attendance_session", `club_id=eq.${clubId}&ngay=eq.${ngay}&select=id`);
  if (!s.ok) return { ok: false, data: null, errors: s.errors };
  const id = s.data?.[0]?.id;
  if (!id) return r;
  const m = await rest.select<{ membership_id: string; trang_thai: TrangThaiDd }>("attendance_mark", `session_id=eq.${id}&select=membership_id,trang_thai`);
  if (!m.ok) return { ok: false, data: null, errors: m.errors };
  const diem = Object.fromEntries((m.data ?? []).map((k) => [k.membership_id, k.trang_thai]));
  return { ...r, data: { ...r.data, buoi_cu: { id, ngay, diem } } };
}

export async function docDiemDanhCuaToi(rest: Rest, termId: string): Promise<Kq<DongCuaEm[]>> {
  const [mk, ss] = await Promise.all([
    rest.select<{ session_id: string; club_id: string; trang_thai: TrangThaiDd }>("attendance_mark", `term_id=eq.${termId}&select=session_id,club_id,trang_thai`),
    rest.select<{ id: string; ngay: string }>("attendance_session", `term_id=eq.${termId}&select=id,ngay`),
  ]);
  if (!mk.ok || !ss.ok) return { ok: false, data: null, errors: mk.ok ? ss.errors : mk.errors };
  const ngay = new Map((ss.data ?? []).map((s) => [s.id, s.ngay]));
  return {
    ok: true,
    errors: [],
    data: (mk.data ?? []).flatMap((m) => (ngay.has(m.session_id) ? [{ club_id: m.club_id, ngay: ngay.get(m.session_id)!, trang_thai: m.trang_thai }] : [])),
  };
}
