/**
 * Đọc dữ liệu cho trang làm bài của học sinh bằng token của CHÍNH học sinh (RLS quyết quyền). Chỉ chọn các cột cần hiển thị:
 * không `mix`, `pass_mark`, `fast_threshold_ms`. Không nhập gì từ `lib/thu_thach/*`.
 */
import type { Kq, Rest } from "../supabase/rest";

export interface ThuThachDong {
  id: string; club_id: string; kind: "QUIZ" | "MEDIA"; title: string; duration_sec: number; per_question_sec: number;
  opens_at: string; closes_at: string; first_session_check: boolean;
}
export interface LuotDong { id: string; challenge_id: string; attempt_no: number; submitted_at: string | null; retake_offered: boolean; deadline_at: string }

const COT = "id,club_id,kind,title,duration_sec,per_question_sec,opens_at,closes_at,first_session_check";
const COT_LUOT = "id,challenge_id,attempt_no,submitted_at,retake_offered,deadline_at";

export async function docThuThachHs(rest: Rest, id: string): Promise<Kq<ThuThachDong | null>> {
  const r = await rest.select<ThuThachDong>("challenge", `id=eq.${encodeURIComponent(id)}&select=${COT}&limit=1`);
  return r.ok ? { ok: true, data: r.data?.[0] ?? null, errors: [] } : { ok: false, data: null, errors: r.errors };
}

/** Lượt mới nhất của CHÍNH học sinh trong thử thách (RLS chỉ cho thấy lượt của mình). */
export async function docLuotMoiNhat(rest: Rest, challengeId: string): Promise<Kq<LuotDong | null>> {
  const r = await rest.select<LuotDong>("attempt", `challenge_id=eq.${encodeURIComponent(challengeId)}&select=${COT_LUOT}&order=attempt_no.desc&limit=1`);
  return r.ok ? { ok: true, data: r.data?.[0] ?? null, errors: [] } : { ok: false, data: null, errors: r.errors };
}

export interface MucDanhSach { thuThach: ThuThachDong; clb: string; luot: LuotDong | null }

/** Mọi thử thách học sinh thấy được (CLB đã liệt kê, học kỳ OPEN) kèm tên CLB và lượt mới nhất. */
export async function docDanhSachHs(rest: Rest): Promise<Kq<MucDanhSach[]>> {
  const tt = await rest.select<ThuThachDong>("challenge", `select=${COT}&order=closes_at`);
  if (!tt.ok) return { ok: false, data: null, errors: tt.errors };
  const ds = tt.data ?? [];
  if (!ds.length) return { ok: true, data: [], errors: [] };
  const [clb, luot] = await Promise.all([
    rest.select<{ id: string; name: string }>("club", `id=in.(${ds.map((d) => d.club_id).join(",")})&select=id,name`),
    rest.select<LuotDong>("attempt", `challenge_id=in.(${ds.map((d) => d.id).join(",")})&select=${COT_LUOT}&order=attempt_no.desc`),
  ]);
  if (!clb.ok) return { ok: false, data: null, errors: clb.errors };
  if (!luot.ok) return { ok: false, data: null, errors: luot.errors };
  const ten = new Map((clb.data ?? []).map((c) => [c.id, c.name]));
  const moiNhat = new Map<string, LuotDong>();
  for (const l of luot.data ?? []) if (!moiNhat.has(l.challenge_id)) moiNhat.set(l.challenge_id, l);
  return { ok: true, errors: [], data: ds.map((d) => ({ thuThach: d, clb: ten.get(d.club_id) ?? "", luot: moiNhat.get(d.id) ?? null })) };
}

/** Có bắt đầu (hoặc làm lại) được không, chỉ để quyết định hiện nút: máy chủ SQL vẫn kiểm lại tất cả. */
export function coTheBatDau(t: ThuThachDong, luot: LuotDong | null, phaseOpen: boolean, bayGio: number): boolean {
  if (!phaseOpen) return false;
  const mo = Date.parse(t.opens_at);
  const dong = Date.parse(t.closes_at);
  if (!(bayGio >= mo && bayGio <= dong)) return false;
  if (!luot) return true;
  return Boolean(luot.submitted_at) && luot.retake_offered && luot.attempt_no === 1;
}

/** Giờ hiện tại (ms) của máy chủ web, tách riêng để trang không gọi hàm không thuần trong lúc dựng giao diện. */
export const bayGio = () => Date.now();
