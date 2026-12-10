/**
 * Đọc/ghi thử thách qua `Rest` bằng token của CHÍNH giáo viên (RLS quyết quyền). Không có đáp án ở file này:
 * đáp án chỉ đọc được ở `dich_vu.ts` (khóa service role, chỉ gọi từ trang giáo viên và đường xuất JSON).
 */
import type { Kq, Loi, Rest } from "../supabase/rest";
import { thanSoanCau, type CauHoi, type CoCau, type DapAn, type DoKho, type LoaiCau, type LoaiThuThach } from "./ngan_hang";

export interface ThuThach {
  id: string; club_id: string; kind: LoaiThuThach; title: string; duration_sec: number; per_question_sec: number; pass_mark: number;
  opens_at: string; closes_at: string; mix: CoCau; first_session_check: boolean; fast_threshold_ms: number | null;
}
interface HangCau {
  id: string; kind: LoaiCau; body: { stem?: unknown; options?: unknown }; difficulty: DoKho; bank_group: string | null;
  points: number; sort: number; voided_at: string | null;
}

const COT_THU_THACH = "id,club_id,kind,title,duration_sec,per_question_sec,pass_mark,opens_at,closes_at,mix,first_session_check,fast_threshold_ms";
const COT_CAU = "id,kind,body,difficulty,bank_group,points,sort,voided_at";

export async function docThuThach(rest: Rest, clubId: string): Promise<Kq<ThuThach | null>> {
  const r = await rest.select<ThuThach>("challenge", `club_id=eq.${encodeURIComponent(clubId)}&select=${COT_THU_THACH}&limit=1`);
  return r.ok ? { ok: true, data: r.data?.[0] ?? null, errors: [] } : { ok: false, data: null, errors: r.errors };
}

/** Thử thách của nhiều CLB (trang danh sách). */
export const docThuThachNhieuClb = (rest: Rest, clubIds: string[]) =>
  clubIds.length ? rest.select<ThuThach>("challenge", `club_id=in.(${clubIds.join(",")})&select=${COT_THU_THACH}`) : Promise.resolve({ ok: true as const, data: [] as ThuThach[], errors: [] as Loi[] });

/** Câu hỏi của thử thách, KHÔNG có đáp án (key = null). Câu đã bỏ (`voided_at`) không đưa vào ngân hàng soạn. */
export async function docCauHoi(rest: Rest, challengeId: string): Promise<Kq<CauHoi[]>> {
  const r = await rest.select<HangCau>("question", `challenge_id=eq.${encodeURIComponent(challengeId)}&voided_at=is.null&select=${COT_CAU}&order=sort,created_at`);
  if (!r.ok) return { ok: false, data: null, errors: r.errors };
  return {
    ok: true, errors: [],
    data: (r.data ?? []).map((h): CauHoi => ({
      id: h.id, kind: h.kind, stem: typeof h.body?.stem === "string" ? h.body.stem : "",
      options: Array.isArray(h.body?.options) ? (h.body.options as unknown[]).filter((x): x is string => typeof x === "string") : undefined,
      difficulty: h.difficulty, bankGroup: h.bank_group, points: h.points, sort: h.sort, key: null,
    })),
  };
}

/** Gắn đáp án (đọc bằng `dich_vu.ts`) vào câu. Câu không có đáp án giữ `key = null` (sẽ bị kiemTraCau từ chối khi lưu lại). */
export const ganDapAn = (cau: CauHoi[], dapAn: Map<string, DapAn>): CauHoi[] => cau.map((c) => ({ ...c, key: (c.id && dapAn.get(c.id)) || null }));

// ------------------------------------------------------------------ quyền (hàm SQL của W4-L1, tra boolean)
export async function laNguoiQuanLy(rest: Rest, challengeId: string): Promise<boolean> {
  const r = await rest.rpc<boolean>("challenge_manage", { ch: challengeId });
  return r.ok && r.data === true;
}
export async function suaDuoc(rest: Rest, challengeId: string): Promise<boolean> {
  const r = await rest.rpc<boolean>("challenge_editable", { ch: challengeId });
  return r.ok && r.data === true;
}

// ------------------------------------------------------------------ ghi
type CaiDat = Omit<ThuThach, "id" | "club_id">;
export const taoThuThach = (rest: Rest, clubId: string, c: CaiDat) =>
  rest.insert<ThuThach>("challenge", { club_id: clubId, kind: c.kind, title: c.title, duration_sec: c.duration_sec, per_question_sec: c.per_question_sec,
    pass_mark: c.pass_mark, opens_at: c.opens_at, closes_at: c.closes_at, mix: c.mix, first_session_check: c.first_session_check, fast_threshold_ms: c.fast_threshold_ms });
/** `kind` không đổi được sau khi tạo (trigger SQL chặn), nên không gửi. */
export const suaThuThach = (rest: Rest, id: string, c: CaiDat) =>
  rest.patch<ThuThach>("challenge", `id=eq.${encodeURIComponent(id)}`, { title: c.title, duration_sec: c.duration_sec, per_question_sec: c.per_question_sec,
    pass_mark: c.pass_mark, opens_at: c.opens_at, closes_at: c.closes_at, mix: c.mix, first_session_check: c.first_session_check, fast_threshold_ms: c.fast_threshold_ms });
export const xoaThuThach = (rest: Rest, id: string) => rest.delete("challenge", `id=eq.${encodeURIComponent(id)}`);

/** Ghi một câu và đáp án qua `soan_cau_hoi` (SQL kiểm lại hình dạng và khóa khi đã có lượt làm). */
export function luuCau(rest: Rest, challengeId: string, c: CauHoi) {
  const t = thanSoanCau(c);
  return rest.rpc<{ id: string }>("soan_cau_hoi", { p_challenge: challengeId, p_question: t.question, p_key: t.key });
}
export const xoaCau = (rest: Rest, challengeId: string, questionId: string) =>
  rest.delete("question", `id=eq.${encodeURIComponent(questionId)}&challenge_id=eq.${encodeURIComponent(challengeId)}`);
